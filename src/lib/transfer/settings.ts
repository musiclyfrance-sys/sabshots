// Settings of the delivery tool, editable in /admin/transfer/settings and stored
// as transfer-settings.json in the private DATA bucket.
import { LANGS, SESSION_TYPES, type Lang, type SessionType } from './config'

export const SETTINGS_KEY = 'transfer-settings.json'

export const OFFER_IDS = ['retouch', 'vault', 'tip', 'souvenir', 'activities', 'reopen'] as const
export type OfferId = (typeof OFFER_IDS)[number]

export interface Offer {
  enabled: boolean
  url: string // Stripe Payment Link (or any https link for activities)
  price: string // free text shown to the client, e.g. "10 €"
}

// One place where a client can leave a review. Each delivery points to one of
// them (its "source"), so a GetYourGuide client gets the review page of the
// exact activity he booked.
export interface ReviewLink {
  id: string // stable slug stored on the delivery, e.g. gyg-eiffel
  label: string // shown in the admin only
  url: string // https link, empty while not available
}

// Standard letter of each session type, written by Yassir in the settings.
// A missing text falls back to the built-in letter (LETTERS in i18n.ts).
export type LetterOverrides = Partial<Record<Lang, Partial<Record<SessionType, string>>>>

export interface TransferSettings {
  whatsapp: string // international number without +, e.g. 33652656404
  reviewLinks: ReviewLink[]
  offers: Record<OfferId, Offer>
  letters: LetterOverrides
  // Where Yassir receives an e-mail for each order (retouching, new date, tip).
  // Also the reply address of the e-mails sent to clients. Empty: no e-mail to him.
  notifyEmail: string
}

export const GOOGLE_REVIEW_ID = 'google'

export const DEFAULT_SETTINGS: TransferSettings = {
  whatsapp: '33652656404',
  reviewLinks: [
    { id: GOOGLE_REVIEW_ID, label: 'Direct ou Google', url: 'https://g.page/r/CSMsvieaSWx8EAE/review' },
    {
      id: 'gyg-eiffel',
      label: 'GetYourGuide, séance Tour Eiffel',
      url: 'https://www.getyourguide.com/scan-review-qr?activity_id=1180063&utm_medium=offline&utm_source=supplier_review_link&utm_campaign=supplier_review_qrcode&utm_content=1180063',
    },
    {
      id: 'gyg-insta',
      label: 'GetYourGuide, séance Instagrammable',
      url: 'https://www.getyourguide.com/scan-review-qr?activity_id=887090&utm_medium=offline&utm_source=supplier_review_link&utm_campaign=supplier_review_qrcode&utm_content=887090',
    },
    { id: 'airbnb', label: 'Airbnb', url: '' },
  ],
  offers: {
    retouch: { enabled: false, url: '', price: '10 €' },
    vault: { enabled: false, url: '', price: '' },
    tip: { enabled: false, url: '', price: '' },
    souvenir: { enabled: false, url: '', price: '' },
    activities: { enabled: false, url: '', price: '' },
    reopen: { enabled: false, url: '', price: '' },
  },
  letters: {},
  notifyEmail: '',
}

function normalizeLetters(raw: unknown): LetterOverrides {
  const out: LetterOverrides = {}
  if (!raw || typeof raw !== 'object') return out
  for (const lang of LANGS) {
    const byType = (raw as Record<string, unknown>)[lang]
    if (!byType || typeof byType !== 'object') continue
    for (const type of SESSION_TYPES) {
      const text = (byType as Record<string, unknown>)[type]
      if (typeof text !== 'string' || !text.trim()) continue
      out[lang] = { ...out[lang], [type]: text.replace(/\r\n/g, '\n').trim().slice(0, 2000) }
    }
  }
  return out
}

const cleanEmail = (v: unknown): string | null => {
  const email = typeof v === 'string' ? v.trim().toLowerCase() : ''
  return email.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/.test(email) ? email : null
}
const isHttpUrl = (v: unknown): v is string => typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v.trim())
const cleanUrl = (v: unknown): string => (isHttpUrl(v) ? v.trim() : '')
const cleanText = (v: unknown, max = 40): string => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const slug = (v: unknown): string =>
  typeof v === 'string'
    ? v
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32)
    : ''

function normalizeReviewLinks(raw: unknown): ReviewLink[] {
  if (!Array.isArray(raw)) return DEFAULT_SETTINGS.reviewLinks.map((l) => ({ ...l }))
  const out: ReviewLink[] = []
  const seen = new Set<string>()
  for (const item of raw.slice(0, 16)) {
    const r = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
    const label = cleanText(r.label, 60)
    const base = slug(r.id) || slug(label)
    if (!base) continue
    let id = base
    for (let n = 2; seen.has(id); n++) id = `${base.slice(0, 28)}-${n}`
    seen.add(id)
    out.push({ id, label: label || id, url: cleanUrl(r.url) })
  }
  // The Google link is the fallback of every source, so it always exists.
  if (!seen.has(GOOGLE_REVIEW_ID)) out.unshift({ ...DEFAULT_SETTINGS.reviewLinks[0] })
  return out
}

// Merges stored or submitted values with the defaults, keeping only valid fields.
export function normalizeSettings(raw: unknown): TransferSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<string, unknown>>
  const offersIn = (r.offers && typeof r.offers === 'object' ? r.offers : {}) as Record<string, unknown>
  const offers = {} as Record<OfferId, Offer>
  for (const id of OFFER_IDS) {
    const o = (offersIn[id] && typeof offersIn[id] === 'object' ? offersIn[id] : {}) as Record<string, unknown>
    const def = DEFAULT_SETTINGS.offers[id]
    const url = 'url' in o ? cleanUrl(o.url) : def.url
    offers[id] = {
      url,
      enabled: url !== '' && (typeof o.enabled === 'boolean' ? o.enabled : def.enabled),
      price: 'price' in o ? cleanText(o.price) : def.price,
    }
  }
  const whatsapp = typeof r.whatsapp === 'string' ? r.whatsapp.replace(/\D/g, '') : ''
  return {
    whatsapp: whatsapp || DEFAULT_SETTINGS.whatsapp,
    reviewLinks: normalizeReviewLinks(r.reviewLinks),
    offers,
    letters: normalizeLetters(r.letters),
    notifyEmail: cleanEmail(r.notifyEmail) ?? '',
  }
}

export type ReviewPlatform = 'google' | 'gyg' | 'airbnb' | 'tripadvisor' | 'other'

export function reviewPlatform(url: string): ReviewPlatform {
  let host = ''
  try {
    host = new URL(url).hostname
  } catch {
    return 'other'
  }
  if (/(^|\.)getyourguide\./.test(host)) return 'gyg'
  if (/(^|\.)airbnb\./.test(host)) return 'airbnb'
  if (/(^|\.)tripadvisor\./.test(host)) return 'tripadvisor'
  if (host === 'g.page' || /(^|\.)google\./.test(host)) return 'google'
  return 'other'
}

// Review link of a delivery: the link of its source, or the Google link when
// that source has none yet (Airbnb for now). Empty when nothing is set.
export function resolveReview(settings: TransferSettings, source: string): { url: string; platform: ReviewPlatform } {
  const own = settings.reviewLinks.find((l) => l.id === source)?.url
  const url = own || settings.reviewLinks.find((l) => l.id === GOOGLE_REVIEW_ID)?.url || ''
  return { url, platform: url ? reviewPlatform(url) : 'other' }
}
