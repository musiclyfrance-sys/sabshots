// Private delivery gallery of a client: https://www.sabshots.com/transfer/<code>
// The secret code is the only key, so the page is never indexed, never
// cached and never sends a referrer. Photos are served by the Worker API.
import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { effectiveStatus, isLang, isValidCode, LANGS, type Lang } from '@/lib/transfer/config'
import { getPayment, getSession, listClientPhotos, paidOrders, type D1Like } from '@/lib/transfer/db'
import { DICTS } from '@/lib/transfer/i18n'
import { normalizeSettings, OFFER_IDS, resolveReview, SETTINGS_KEY } from '@/lib/transfer/settings'
import { mailEnabled } from '@/lib/transfer/mail'
import { paymentsEnabled } from '@/lib/transfer/stripe'
import { uniqueNames, zipParts } from '@/lib/transfer/zip'
import { SESSION_COOKIE, verifySession } from '@/lib/cms/session'
import TransferView, { type TransferViewProps } from '@/components/transfer/TransferView'

export const dynamic = 'force-dynamic'

interface Bindings {
  TDB?: D1Like
  STRIPE_SECRET_KEY?: string
  RESEND_API_KEY?: string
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

// Time of the request (the page is dynamic: rendered once per visit). It also
// starts the countdowns, so the first frame matches the server.
function requestTime(): number {
  return Date.now()
}

// One database read per request, shared by the metadata and the page.
const loadSession = cache(async (code: string) => {
  if (!isValidCode(code)) return null
  const { env } = await getCloudflareContext({ async: true })
  const db = (env as unknown as Bindings).TDB
  return db ? getSession(db, code) : null
})

const loadPhotos = cache(async (code: string) => {
  const { env } = await getCloudflareContext({ async: true })
  const db = (env as unknown as Bindings).TDB
  return db ? listClientPhotos(db, code) : []
})

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params
  const dict = DICTS[chooseLang((await headers()).get('accept-language'), null)]
  // The link preview (WhatsApp, iMessage) is read by the client: it uses the
  // language of the delivery, like the WhatsApp message, and shows the starred
  // photo, or the first one. Anyone holding the link can see the photos anyway.
  const session = await loadSession(code)
  const share = DICTS[session?.lang ?? 'en']
  let cover: number | null = null
  if (session && effectiveStatus(session) === 'active') {
    const photos = await loadPhotos(code)
    cover = photos.some((p) => p.idx === session.cover_idx) ? session.cover_idx : (photos[0]?.idx ?? null)
  }
  const images = cover ? [{ url: `/api/t/${code}/p/${cover}/thumb`, alt: share.pageTitle }] : undefined
  return {
    title: dict.pageTitle,
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    referrer: 'no-referrer',
    openGraph: { type: 'website', siteName: 'SabShots', title: share.pageTitle, description: share.metaDescription, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: share.pageTitle, description: share.metaDescription, images },
  }
}

export default async function TransferPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ code }, query] = await Promise.all([params, searchParams])
  if (!isValidCode(code)) notFound()

  const { env } = await getCloudflareContext({ async: true })
  const bindings = env as unknown as Bindings
  if (!bindings.TDB) notFound()

  const session = await loadSession(code)
  if (!session) notFound()

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()])
  const isAdmin = (await verifySession(cookieStore.get(SESSION_COOKIE)?.value)) !== null
  const now = requestTime()
  const status = effectiveStatus(session, now)
  // Yassir sees a draft before sending it. Once expired, he sees exactly what
  // the client sees (the expired page), which is what he wants to check.
  const canView = status === 'active' || (isAdmin && status === 'draft')
  const payEnabled = paymentsEnabled(bindings)

  // Back from Stripe: which order was paid, for the right confirmation.
  const paidId = typeof query.paid === 'string' && /^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(query.paid) ? query.paid : null
  const [photos, rawSettings, orders, paidRow] = await Promise.all([
    canView || status === 'grace' ? loadPhotos(code) : Promise.resolve([]),
    bindings.DATA ? bindings.DATA.get(SETTINGS_KEY).then((o) => (o ? o.json() : null)) : Promise.resolve(null),
    payEnabled && canView ? paidOrders(bindings.TDB, code) : Promise.resolve(null),
    paidId ? getPayment(bindings.TDB, paidId) : Promise.resolve(null),
  ])
  const settings = normalizeSettings(rawSettings)
  // Expired page: only the cover is used (blurred), the other photos stay hidden.
  const originals = photos.filter((p) => !p.order_id)
  const veilIdx = originals.some((p) => p.idx === session.cover_idx) ? session.cover_idx : (originals[0]?.idx ?? null)
  const shown = canView ? photos : []
  // Retouched photos come first and are named apart from the originals (the
  // same file name in both groups is expected: DSC_1001.jpg and its retouch).
  const names = new Map<number, string>()
  for (const group of [shown.filter((p) => p.order_id), shown.filter((p) => !p.order_id)]) {
    uniqueNames(group).forEach((n, i) => names.set(group[i].idx, n))
  }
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
    isAdminPreview: isAdmin && status === 'draft',
    expiresAt: session.expires_at,
    graceUntil: session.grace_until,
    coverIdx: session.cover_idx,
    photos: shown.map((p) => ({ idx: p.idx, w: p.width ?? 3, h: p.height ?? 2, size: p.size, name: names.get(p.idx) ?? '', ...(p.order_id ? { r: true } : {}) })),
    zip: zipParts(shown).map((part) => ({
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
    payEnabled,
    veilIdx: status === 'grace' ? veilIdx : null,
    photoCount: session.photo_count,
    serverNow: now,
    paidReturn: typeof query.paid === 'string',
    paidOrder:
      paidRow && paidRow.code === code && paidRow.status === 'paid'
        ? { kind: paidRow.kind, qty: paidRow.qty, amount: paidRow.amount, paidAt: paidRow.paid_at ?? now }
        : null,
    maxPaidDays: orders?.maxExtendDays ?? 0,
    retouched: orders?.retouched ?? [],
    retouchOrders: orders?.retouchOrders ?? [],
    mailOn: mailEnabled(bindings),
    tipped: orders?.tipped ?? 0,
    isAdmin,
  }
  return <TransferView {...props} />
}
