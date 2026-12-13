// Private delivery gallery of a client: https://www.sabshots.com/transfer/<code>
// The secret code is the only key, so the page is never indexed, never
// cached and never sends a referrer. Photos are served by the Worker API.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { effectiveStatus, isLang, isValidCode, LANGS, type Lang } from '@/lib/transfer/config'
import { getSession, listPhotos, type D1Like } from '@/lib/transfer/db'
import { DICTS } from '@/lib/transfer/i18n'
import { normalizeSettings, OFFER_IDS, resolveReview, SETTINGS_KEY } from '@/lib/transfer/settings'
import { uniqueNames, zipParts } from '@/lib/transfer/zip'
import { SESSION_COOKIE, verifySession } from '@/lib/cms/session'
import TransferView, { type TransferViewProps } from '@/components/transfer/TransferView'

export const dynamic = 'force-dynamic'

interface Bindings {
  TDB?: D1Like
  DATA?: { get(key: string): Promise<{ json(): Promise<unknown> } | null> }
}

// Phone language first, then the language set by Yassir, then English.
function chooseLang(acceptLanguage: string | null, fallback: Lang | null): Lang {
  for (const part of (acceptLanguage ?? '').split(',')) {
    const base = part.split(';')[0].trim().toLowerCase().split('-')[0]
    if (isLang(base)) return base
  }
  return fallback ?? 'en'
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = chooseLang((await headers()).get('accept-language'), null)
  const dict = DICTS[lang]
  return {
    title: dict.pageTitle,
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    referrer: 'no-referrer',
    openGraph: { title: dict.pageTitle, description: dict.metaDescription },
    twitter: { title: dict.pageTitle, description: dict.metaDescription },
  }
}

export default async function TransferPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  if (!isValidCode(code)) notFound()

  const { env } = await getCloudflareContext({ async: true })
  const bindings = env as unknown as Bindings
  if (!bindings.TDB) notFound()

  const session = await getSession(bindings.TDB, code)
  if (!session) notFound()

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()])
  const isAdmin = (await verifySession(cookieStore.get(SESSION_COOKIE)?.value)) !== null
  const status = effectiveStatus(session)
  const canView = status === 'active' || (isAdmin && status !== 'deleted')

  const [photos, rawSettings] = await Promise.all([
    canView ? listPhotos(bindings.TDB, code) : Promise.resolve([]),
    bindings.DATA ? bindings.DATA.get(SETTINGS_KEY).then((o) => (o ? o.json() : null)) : Promise.resolve(null),
  ])
  const settings = normalizeSettings(rawSettings)
  const names = uniqueNames(photos)
  const review = resolveReview(settings, session.source)

  const props: TransferViewProps = {
    code,
    name: session.client_name,
    sessionType: session.session_type,
    source: session.source,
    customLetter: session.letter,
    standardLetters: Object.fromEntries(
      LANGS.flatMap((l) => {
        const text = settings.letters[l]?.[session.session_type]
        return text ? [[l, text]] : []
      })
    ),
    status,
    canView,
    isAdminPreview: isAdmin && status !== 'active',
    expiresAt: session.expires_at,
    graceUntil: session.grace_until,
    coverIdx: session.cover_idx,
    photos: photos.map((p, i) => ({ idx: p.idx, w: p.width ?? 3, h: p.height ?? 2, size: p.size, name: names[i] })),
    zip: zipParts(photos).map((part) => ({
      count: part.length,
      bytes: part.reduce((sum, p) => sum + p.size, 0),
    })),
    initialLang: chooseLang(headerStore.get('accept-language'), session.lang),
    whatsapp: settings.whatsapp,
    reviewUrl: review.url,
    reviewPlatform: review.platform,
    offers: OFFER_IDS.filter((id) => settings.offers[id].enabled).map((id) => ({
      id,
      url: settings.offers[id].url,
      price: settings.offers[id].price,
    })),
  }
  return <TransferView {...props} />
}
