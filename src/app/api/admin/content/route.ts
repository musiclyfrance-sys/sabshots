import { revalidatePath } from 'next/cache'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { getContentWithVersion, saveContent, type VersionedContent } from '@/lib/cms/store'
import { isAdmin } from '@/lib/cms/require-admin'
import { changedPublicUrls, queueForIndexNow } from '@/lib/indexnow'
import type { CmsContent } from '@/lib/cms/types'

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
  if (!sentVersion) return json({ error: STALE_PAGE }, 428)

  let content: CmsContent
  try {
    content = await request.json()
  } catch {
    return json({ error: 'JSON invalide' }, 400)
  }
  if (!content || !Array.isArray(content.albums) || !Array.isArray(content.posts)) {
    return json({ error: 'Contenu invalide' }, 400)
  }
  // Optional experience overrides: absent is fine, but a present record must be
  // a plain object of plain objects, so a malformed save cannot land. Arrays
  // must be arrays, and an admin-created experience must carry its name (the
  // public page is built from it).
  const experiences: unknown = content.experiences
  if (experiences !== undefined) {
    if (experiences === null || typeof experiences !== 'object' || Array.isArray(experiences)) {
      return json({ error: 'Contenu invalide' }, 400)
    }
    for (const value of Object.values(experiences)) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return json({ error: 'Contenu invalide' }, 400)
      }
      const override = value as Record<string, unknown>
      if (override.galleryPhotos !== undefined && !Array.isArray(override.galleryPhotos)) {
        return json({ error: 'Contenu invalide' }, 400)
      }
      if (override.introParagraphs !== undefined && !Array.isArray(override.introParagraphs)) {
        return json({ error: 'Contenu invalide' }, 400)
      }
      if (override.custom === true && (typeof override.name !== 'string' || !override.name.trim())) {
        return json({ error: 'Contenu invalide' }, 400)
      }
    }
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
