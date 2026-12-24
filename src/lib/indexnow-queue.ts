// IndexNow, second half: the hourly job that actually tells the search engines.
// Saving in the admin only adds the changed public pages to a small waiting list in
// the private DATA bucket (see indexnow.ts):
//   indexnow/pending.json   { "https://www.sabshots.com/blog/x": "2026-12-19T10:00:00.000Z" }
// This job, run by the Worker's hourly cron (cf-worker.mjs), sends the pages that
// have been left alone for a while in one message. A page saved five times in a row
// is therefore announced once, with its final content, as the protocol asks.
// This file is bundled into the Worker entry: relative imports only.

export const INDEXNOW_HOST = 'www.sabshots.com'
// Public by design: the same value is served at /<key>.txt (public folder) so the
// search engines can check that a notification really comes from this site.
export const INDEXNOW_KEY = 'd11bb203093a37cba5a3b82f099c91c2'
export const INDEXNOW_PENDING_KEY = 'indexnow/pending.json'

// Doors of the protocol, in the order they are tried. An engine passes the pages it
// accepts on to all the others: on 2026-12-24, Bing crawled pages sent to Seznam,
// Amazon and Naver about 20 seconds later. Microsoft's own two doors come last: all
// Cloudflare Workers look like a single client to them, and that client is over the
// limit around the clock (429).
const ENDPOINTS = [
  'https://search.seznam.cz/indexnow',
  'https://indexnow.amazonbot.amazon/indexnow',
  'https://searchadvisor.naver.com/indexnow',
  'https://yandex.com/indexnow',
  'https://indexnow.yep.com/indexnow',
  'https://www.bing.com/indexnow',
  'https://api.indexnow.org/indexnow',
]
// One acceptance is enough for the protocol. A second one, from another engine, keeps
// Bing informed even if the first silently stops passing pages on.
const WANTED = 2
// A page is announced once it has not changed for this long.
const SETTLE_MS = 10 * 60 * 1000
// A page that could not be announced for this long is dropped from the list (the
// search engines still find it through the sitemap).
const GIVE_UP_MS = 7 * 24 * 60 * 60 * 1000
// Only public pages are ever announced: the home page, the section lists and their
// detail pages. Nothing under /transfer, /admin or /api can pass this filter.
const PUBLIC_URL = /^https:\/\/www\.sabshots\.com\/(?:(?:portfolio|blog|experiences)(?:\/[a-z0-9-]{1,80})?|about|faq)?$/

const JSON_FILE = { contentType: 'application/json', cacheControl: 'no-store' }

// URL -> ISO time of its last change
export type PendingUrls = Record<string, string>

interface StoredObject {
  etag: string
  text(): Promise<string>
}
interface DataBucket {
  get(key: string): Promise<StoredObject | null>
  put(
    key: string,
    value: string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string }; onlyIf?: { etagMatches: string } }
  ): Promise<unknown | null>
}
type Send = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string; redirect: 'manual'; signal?: AbortSignal }
) => Promise<{ status: number; body?: { cancel(): Promise<void> } | null }>

export function isPublicUrl(url: string): boolean {
  return PUBLIC_URL.test(url)
}

// Keeps only well-formed entries for public pages. Null means the file is unreadable.
function parsePending(text: string): PendingUrls | null {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const pending: PendingUrls = {}
  for (const [url, at] of Object.entries(raw as Record<string, unknown>)) {
    if (isPublicUrl(url) && typeof at === 'string') pending[url] = at
  }
  return pending
}

// Sends the pages whose changes have settled, then removes them from the waiting
// list. Returns how many pages were announced. Never throws.
export async function flushIndexNow(
  env: { DATA?: DataBucket },
  now: number = Date.now(),
  send: Send = fetch as unknown as Send
): Promise<number> {
  try {
    const bucket = env.DATA
    if (!bucket) return 0
    const stored = await bucket.get(INDEXNOW_PENDING_KEY)
    if (!stored) return 0
    const pending = parsePending(await stored.text())
    if (!pending) {
      // Unreadable list: start again from an empty one, so saves can fill it again.
      await bucket.put(INDEXNOW_PENDING_KEY, '{}', { httpMetadata: JSON_FILE, onlyIf: { etagMatches: stored.etag } })
      return 0
    }

    const age = (at: string) => now - (Date.parse(at) || 0)
    const due = Object.keys(pending).filter((url) => age(pending[url]) >= SETTLE_MS)
    if (due.length === 0) return 0

    let acceptances = 0
    const body = JSON.stringify({
      host: INDEXNOW_HOST,
      key: INDEXNOW_KEY,
      keyLocation: `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`,
      urlList: due,
    })
    for (const endpoint of ENDPOINTS) {
      let status = 0
      try {
        const response = await send(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body,
          // A redirect (captcha page, moved address) must not pass for an acceptance.
          redirect: 'manual',
          signal: AbortSignal.timeout(10_000),
        })
        status = response.status
        // Only the status matters: let go of the rest of the answer.
        response.body?.cancel().catch(() => {})
      } catch (e) {
        console.warn('indexnow: not sent via', new URL(endpoint).host + ',', (e as Error).message)
      }
      console.log(`indexnow: status ${status} at ${new URL(endpoint).host} for ${due.length} page(s)`)
      // 200: received. 202: received, the key is being checked (first use).
      if (status === 200 || status === 202) acceptances++
      if (acceptances === WANTED) break
    }
    const accepted = acceptances > 0
    if (!accepted) console.warn(`indexnow: refused by every engine, ${due.length} page(s) not announced`)

    // Accepted pages leave the list. Refused ones stay for the next hour, unless
    // they have been waiting for too long.
    const sentAt = new Map(due.map((url) => [url, pending[url]]))
    let current: StoredObject | null = stored
    let list = pending
    for (let attempt = 0; attempt < 4; attempt++) {
      const next: PendingUrls = {}
      for (const [url, at] of Object.entries(list)) {
        // Changed again while the message was being sent: keep it for the next run.
        const handled = sentAt.get(url) === at
        if (handled && (accepted || age(at) >= GIVE_UP_MS)) continue
        next[url] = at
      }
      if (Object.keys(next).length === Object.keys(list).length) break
      const written: unknown = await bucket.put(INDEXNOW_PENDING_KEY, JSON.stringify(next), {
        httpMetadata: JSON_FILE,
        onlyIf: { etagMatches: current.etag },
      })
      if (written) break
      // A save added pages in the meantime: read the list again and retry.
      current = await bucket.get(INDEXNOW_PENDING_KEY)
      if (!current) break
      list = parsePending(await current.text()) ?? {}
    }
    return accepted ? due.length : 0
  } catch (e) {
    console.warn('indexnow: flush failed,', (e as Error).message)
    return 0
  }
}
