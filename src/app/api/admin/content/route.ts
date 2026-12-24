import { revalidatePath } from 'next/cache'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { getContentWithVersion, saveContent, type VersionedContent } from '@/lib/cms/store'
import { isAdmin } from '@/lib/cms/require-admin'
import { changedPublicUrls, queueForIndexNow } from '@/lib/indexnow'
import { ADMIN_FORMAT, ADMIN_FORMAT_HEADER, type CmsContent } from '@/lib/cms/types'

export const dynamic = 'force-dynamic'

// The admin sends back the version of content.json it loaded. A save is refused
// when the stored file has moved on since, so two saves (two tabs, two devices,
// or a site update) can never silently overwrite each other.
const VERSION_HEADER = 'x-content-version'
const NO_VERSION = 'none'
const PRIVATE = { 'Cache-Control': 'private, no-store' }

const STALE_PAGE =
  "Cette page date d'avant une mise à jour du site. Copie le texte que tu viens d'écrire, recharge la page, puis refais ta modification."
const CONFLICT =
  "Le contenu a été modifié ailleurs depuis l'ouverture de cette page (autre onglet, autre appareil ou mise à jour du site). Copie d'abord le texte que tu viens d'écrire, recharge la page pour récupérer la dernière version, puis refais ta modification."
const REFRESH_WARNING =
  "Enregistré, mais le rafraîchissement du site public n'est pas confirmé. Si l'ancien contenu s'affiche encore dans quelques minutes, réenregistre une fois."
const UNAVAILABLE = 'Le stockage ne répond pas. Réessaie dans un instant.'

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...PRIVATE, ...headers } })
}

// The experience pages read their settings as they are stored, and a page that
// crashes stays broken until the next save. A malformed save is therefore refused:
// an address must be a plain slug, a text a valid string, a list must only hold
// complete items, and a page created in the admin must carry the name it is built
// from. Every setting is optional.
const EXPERIENCE_TEXTS = [
  'name', 'badge', 'h1', 'heroSubtitle', 'cardTagline', 'titleTag', 'metaDescription', 'introH2',
  'galleryH2', 'gallerySubtitle', 'spotsH2', 'faqH2', 'galleryAlbumSlug', 'cardImage', 'cardImageAlt',
  'cardImageAltFor', 'ogImage',
]
const EXPERIENCE_LISTS = {
  galleryPhotos: ['id', 'src', 'alt'],
  spots: ['title', 'text'],
  faq: ['question', 'answer'],
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown) => typeof value === 'string' && value.isWellFormed()
const validTexts = (list: unknown) => list === undefined || (Array.isArray(list) && list.every(isText))

function validExperiences(experiences: unknown): boolean {
  if (experiences === undefined) return true
  if (!isRecord(experiences)) return false
  return Object.entries(experiences).every(([slug, o]) =>
    /^[a-z0-9-]+$/.test(slug) && isRecord(o) &&
    EXPERIENCE_TEXTS.every((key) => o[key] === undefined || isText(o[key])) &&
    Object.entries(EXPERIENCE_LISTS).every(([key, fields]) => {
      const list = o[key]
      return list === undefined || (Array.isArray(list) && list.every((item) => isRecord(item) && fields.every((f) => isText(item[f]))))
    }) &&
    validTexts(o.introParagraphs) &&
    (o.draft === undefined || typeof o.draft === 'boolean') &&
    (o.custom !== true || (typeof o.name === 'string' && o.name.trim() !== ''))
  )
}

export async function GET() {
  if (!(await isAdmin())) return json({ error: 'unauthorized' }, 401)
  try {
    const { content, version } = await getContentWithVersion()
    return json(content, 200, { [VERSION_HEADER]: version ?? NO_VERSION })
  } catch {
    return json({ error: UNAVAILABLE }, 503)
  }
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) return json({ error: 'unauthorized' }, 401)

  const sentVersion = request.headers.get(VERSION_HEADER)
  if (!sentVersion || request.headers.get(ADMIN_FORMAT_HEADER) !== ADMIN_FORMAT) return json({ error: STALE_PAGE }, 428)

  let content: CmsContent
  try {
    content = await request.json()
  } catch {
    return json({ error: 'JSON invalide' }, 400)
  }
  if (
    !content || !Array.isArray(content.albums) || !Array.isArray(content.posts) ||
    !validExperiences(content.experiences) || !validTexts(content.experienceOrder)
  ) {
    return json({ error: 'Contenu invalide' }, 400)
  }

  let before: VersionedContent
  try {
    before = await getContentWithVersion()
  } catch {
    return json({ error: UNAVAILABLE }, 503)
  }
  if ((before.version ?? NO_VERSION) !== sentVersion) return json({ error: CONFLICT }, 409)

  let version: string | null
  try {
    // Conditional write: R2 itself refuses it if another save landed in between.
    version = await saveContent(content, before.version)
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
  if (version === null) return json({ error: CONFLICT }, 409)

  // Public pages are cached until something changes: refresh the ones that read
  // this content. This is the only moment they are rebuilt, apart from a deploy,
  // so a failure here is reported to the admin instead of being swallowed.
  let refreshed = true
  try {
    for (const path of ['/', '/portfolio', '/blog', '/experiences', '/sitemap.xml']) revalidatePath(path)
    for (const route of ['/portfolio/[slug]', '/blog/[slug]', '/experiences/[slug]']) revalidatePath(route, 'page')
  } catch (e) {
    refreshed = false
    console.warn('admin save: pages not refreshed,', (e as Error).message)
  }
  if (!(await purgeEdgeCache())) refreshed = false
  await notifySearchEngines(request, before.content, content)

  return json(refreshed ? { ok: true, version } : { ok: true, version, warning: REFRESH_WARNING })
}

// Workers Cache keeps a copy of the public pages at the edge. Purge it so a change
// saved in the admin is visible right away. The refresh marks are written to the
// database just after the response leaves, so a visitor arriving in that instant
// can put the old page back at the edge: a second purge sweeps it away.
interface EdgeCache {
  purge(options: { purgeEverything: boolean }): Promise<{ success: boolean; errors?: unknown } | undefined>
}

// Only one delayed purge waits at a time: quick successive saves share it, which
// also protects the small purge budget (five per minute, shared bucket).
let secondPurgePending = false

async function purgeEdgeCache(): Promise<boolean> {
  try {
    const { ctx } = await getCloudflareContext({ async: true })
    const cache = (ctx as unknown as { cache?: EdgeCache }).cache
    if (!cache) return true
    const ok = await purgeOnce(cache)
    if (!secondPurgePending) {
      secondPurgePending = true
      ctx.waitUntil(
        new Promise((resolve) => setTimeout(resolve, 15_000))
          .then(() => purgeOnce(cache))
          .finally(() => { secondPurgePending = false })
      )
    }
    return ok
  } catch (e) {
    console.warn('admin save: edge cache not purged,', (e as Error).message)
    return false
  }
}

async function purgeOnce(cache: EdgeCache): Promise<boolean> {
  try {
    const result = await cache.purge({ purgeEverything: true })
    if (result?.success) return true
    console.warn('admin save: edge cache purge refused,', JSON.stringify(result?.errors ?? null))
    return false
  } catch (e) {
    console.warn('admin save: edge cache not purged,', (e as Error).message)
    return false
  }
}

// Adds the public pages that just changed to the IndexNow waiting list (the hourly
// job then tells Bing). Done after the response, only from the live site, and never
// able to fail a save.
async function notifySearchEngines(request: Request, before: CmsContent, after: CmsContent): Promise<void> {
  try {
    const host = request.headers.get('host') ?? new URL(request.url).host
    if (host.toLowerCase() !== 'www.sabshots.com') return
    const urls = changedPublicUrls(before, after)
    if (urls.length === 0) return
    const { ctx } = await getCloudflareContext({ async: true })
    ctx.waitUntil(queueForIndexNow(urls))
  } catch (e) {
    console.warn('admin save: search engines not notified,', (e as Error).message)
  }
}
