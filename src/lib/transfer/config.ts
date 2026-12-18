// Photo delivery tool (/transfer): shared constants and small helpers.
// Used by the Worker API (cf-worker.mjs), the Next.js pages and the admin.

export const SESSION_TYPES = ['solo', 'couple', 'proposal', 'honeymoon', 'family', 'friends', 'birthday'] as const
export type SessionType = (typeof SESSION_TYPES)[number]

// Where the client booked. It picks the review button: each source is one of
// the review links set in /admin/transfer/settings (google, gyg-eiffel...).
export type Source = string

export const LANGS = ['en', 'fr', 'es', 'it', 'de', 'pt'] as const
export type Lang = (typeof LANGS)[number]

export const DAY = 24 * 60 * 60 * 1000
export const ACCESS_DAYS = 7 // free access after the link is activated
export const GRACE_DAYS = 7 // photos kept (hidden) before automatic deletion

// Paid extensions (Stripe). Each step costs 5 € more: 7 days is the quick fix,
// 30 days the best value per day (shown as such), 14 days sits in between.
// Amounts in cents, VAT included. Changing a price here is enough.
export const EXTEND_CURRENCY = 'eur'
export const EXTEND_PLANS = [
  { days: 7, amount: 900 },
  { days: 14, amount: 1400 },
  { days: 30, amount: 1900 },
] as const
export type ExtendPlan = (typeof EXTEND_PLANS)[number]
export const BEST_PLAN_DAYS = 30
export function planFor(days: unknown): ExtendPlan | undefined {
  return EXTEND_PLANS.find((p) => p.days === days)
}

// Add-ons sold on the delivery page (Stripe as well).
// Retouching: the client picks the photos, at least RETOUCH_MIN, paid per
// photo. The gallery then stays open at least RETOUCH_KEEP_DAYS, so the
// retouched photos can be added to it and downloaded.
export const RETOUCH_UNIT = 100
export const RETOUCH_MIN = 10
export const RETOUCH_KEEP_DAYS = 14
// Retouched photos are delivered within this many days of the payment. The
// client sees the date, and Yassir gets a reminder the day before.
export const RETOUCH_DELIVERY_DAYS = 3
export function retouchDueAt(paidAt: number): number {
  return paidAt + RETOUCH_DELIVERY_DAYS * DAY
}
// Retouched photos the client already paid for elsewhere (on GetYourGuide for
// instance): one free order per delivery, added by Yassir from the admin. It
// sends no e-mail, has no due date, and the client only sees it once delivered.
const PREPAID_PREFIX = 'prepaid_'
export function prepaidOrderId(code: string): string {
  return PREPAID_PREFIX + code
}
export function isPrepaidOrder(id: string): boolean {
  return id.startsWith(PREPAID_PREFIX)
}
// Folder of the retouched photos inside "Download all" (language of the delivery).
export const RETOUCH_FOLDER: Record<Lang, string> = {
  en: 'Retouched',
  fr: 'Retouchées',
  es: 'Retocadas',
  it: 'Ritoccate',
  de: 'Retuschiert',
  pt: 'Retocadas',
}
// Tips: three amounts, the middle one is the natural pick.
export const TIP_AMOUNTS = [500, 1000, 2000] as const
export type PaymentKind = 'extend' | 'retouch' | 'tip'

// Photo numbers of a retouching order, stored as a JSON array.
export function parseItems(raw: string | null): number[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(list) ? list.filter((n): n is number => Number.isInteger(n) && n > 0) : []
  } catch {
    return []
  }
}

// Photos per ZIP file. A whole session fits in one ZIP, like WeTransfer; in
// practice only MAX_PART_BYTES (3.5 GB, the classic ZIP limit) splits it.
export const ZIP_PART_SIZE = 2000

// Labels shown in the admin (French).
export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  solo: 'Solo',
  couple: 'Couple',
  proposal: 'Demande en mariage',
  honeymoon: 'Lune de miel',
  family: 'Famille',
  friends: 'Amis',
  birthday: 'Anniversaire',
}

export const LANG_LABELS: Record<Lang, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  it: 'Italiano',
  de: 'Deutsch',
  pt: 'Português',
}

// R2 keys of the three versions of a photo, in the private TRANSFERS bucket.
export type PhotoVariant = 'thumb' | 'view' | 'orig'
export function photoKey(code: string, idx: number, variant: PhotoVariant): string {
  const folder = variant === 'thumb' ? 't' : variant === 'view' ? 'v' : 'o'
  return `${code}/${folder}/${idx}.jpg`
}

// 5 characters from an alphabet without look-alike characters (no 0/O/o,
// no 1/I/l/i): 55^5 is about 503 million possible links. The Worker also
// blocks a visitor for an hour after 20 wrong codes (guard table), so a link
// cannot be found by trying codes at random.
const CODE_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
export const CODE_LENGTH = 5
export function generateCode(): string {
  // Rejection sampling keeps every character equally likely (220 = 4 x 55).
  let out = ''
  while (out.length < CODE_LENGTH) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < 220 && out.length < CODE_LENGTH) out += CODE_ALPHABET[b % CODE_ALPHABET.length]
    }
  }
  return out
}
// Links sent before the switch to 5 characters had 12 lowercase characters:
// they keep working until their gallery expires.
export function isValidCode(code: string): boolean {
  return /^[2-9a-hjkmnp-zA-HJ-NP-Z]{5}$/.test(code) || /^[23456789abcdefghjkmnpqrstuvwxyz]{12}$/.test(code)
}

export function isSessionType(v: unknown): v is SessionType {
  return typeof v === 'string' && (SESSION_TYPES as readonly string[]).includes(v)
}
export function isSource(v: unknown): v is Source {
  return typeof v === 'string' && /^[a-z0-9-]{1,32}$/.test(v)
}

// Original file name of a photo, made safe to show and to download: no folders,
// no control characters, at most 120 characters. Falls back to a neutral name.
export function safeFileName(name: string | null | undefined, idx: number): string {
  const base = String(name ?? '')
    .split(/[\\/]/)
    .pop()!
    .replace(/[\u0000-\u001f\u007f"<>|:*?]/g, '')
    .trim()
    .slice(-120)
  return base && base !== '.' && base !== '..' ? base : `SabShots-Paris-${String(idx).padStart(3, '0')}.jpg`
}
export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && (LANGS as readonly string[]).includes(v)
}

// Picks the best supported language from an Accept-Language header or a
// navigator.languages list. Falls back to English.
export function pickLang(preferences: string | readonly string[] | null | undefined): Lang {
  const list: readonly string[] = Array.isArray(preferences)
    ? preferences
    : String(preferences ?? '')
        .split(',')
        .map((part) => part.split(';')[0].trim())
  for (const tag of list) {
    const base = String(tag).toLowerCase().split('-')[0]
    if (isLang(base)) return base
  }
  return 'en'
}

export type SessionStatus = 'draft' | 'active' | 'grace' | 'deleted'

export interface TransferSession {
  code: string
  client_name: string
  session_type: SessionType
  source: Source
  lang: Lang | null
  phone: string | null
  letter: string | null
  note: string | null
  shoot_date: string | null
  cover_idx: number | null
  status: 'draft' | 'active' | 'deleted' | 'removed' // removed: erased and hidden from the admin, the code is never reused
  created_at: number
  activated_at: number | null
  expires_at: number | null
  grace_until: number | null
  deleted_at: number | null
  photo_count: number
  total_bytes: number
}

export interface TransferPhoto {
  idx: number
  name: string
  size: number // bytes stored (compressed file, or the original)
  src_size?: number | null // bytes of the file chosen in the admin (null before compression existed)
  crc32: number
  width: number | null
  height: number | null
  order_id?: string | null // retouched photo: the retouching order it belongs to
}

// Status as seen by the client at a given time.
export function effectiveStatus(s: TransferSession, now = Date.now()): SessionStatus {
  if (s.status === 'deleted' || s.status === 'removed') return 'deleted'
  if (s.status === 'draft') return 'draft'
  if (s.expires_at !== null && now > s.expires_at) {
    return s.grace_until !== null && now > s.grace_until ? 'deleted' : 'grace'
  }
  return 'active'
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 MB'
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`
}
