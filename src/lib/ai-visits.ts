// Counter of the visits sent by AI assistants (ChatGPT, Perplexity, Gemini, Copilot,
// Claude). The browser reports the assistant's name and the landing page once per
// arrival (see components/BookingLink.tsx); this handler, called from cf-worker.mjs,
// adds one to a small monthly file in the private DATA bucket:
//   stats/ai-visits-2026-12.json
//   { "2026-12-19": { "ChatGPT": { "/experiences/eiffel-tower-photographer": 2 } } }
// No cookie, no IP address, no identifier: a day (UTC), a name, a page and a count.
import { AI_SOURCE_NAMES } from './booking'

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
interface VisitEnv {
  DATA?: DataBucket
}
interface WaitUntil {
  waitUntil(promise: Promise<unknown>): void
}

type Counts = Record<string, Record<string, Record<string, number>>>

const ROUTE = '/api/ai-visit'
// Public pages only: the home page, the section lists and their detail pages.
const PUBLIC_PATH = /^\/(?:(?:portfolio|blog|experiences)(?:\/[a-z0-9-]{1,80})?|about|faq)?$/
const MAX_BODY_CHARS = 300
// At most this many distinct pages per source and per day: real visits land on a
// handful of known pages, so the cap only stops someone inventing endless slugs.
const MAX_PATHS_PER_SOURCE_DAY = 40
const MAX_FILE_CHARS = 200_000
const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

export async function handleAiVisit(request: Request, env: VisitEnv, ctx: WaitUntil): Promise<Response | null> {
  const url = new URL(request.url)
  if (url.pathname !== ROUTE) return null
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })

  // Only the site's own pages may report a visit.
  const origin = request.headers.get('origin')
  const sameOrigin = request.headers.get('sec-fetch-site') === 'same-origin' || origin === url.origin
  if (!sameOrigin || !env.DATA) return done()

  if (Number(request.headers.get('content-length') ?? '0') > 4 * MAX_BODY_CHARS) return done()

  let source: unknown
  let path: unknown
  try {
    const text = await request.text()
    if (text.length > MAX_BODY_CHARS) return done()
    ;({ source, path } = JSON.parse(text) as { source?: unknown; path?: unknown })
  } catch {
    return done()
  }
  if (typeof source !== 'string' || !AI_SOURCE_NAMES.includes(source)) return done()
  if (typeof path !== 'string' || !PUBLIC_PATH.test(path)) return done()

  ctx.waitUntil(
    record(env.DATA, source, path).catch((err) => console.warn('ai-visit: not recorded,', (err as Error).message))
  )
  return done()
}

// Read, add one, write back only if nobody else wrote in between (R2 conditional
// write); a few tries cover two visits landing at the same moment.
async function record(bucket: DataBucket, source: string, path: string): Promise<void> {
  const day = new Date().toISOString().slice(0, 10)
  const key = `stats/ai-visits-${day.slice(0, 7)}.json`
  for (let attempt = 0; attempt < 4; attempt++) {
    const existing = await bucket.get(key)
    let counts: Counts = {}
    if (existing) {
      const text = await existing.text()
      if (text.length > MAX_FILE_CHARS) return
      counts = JSON.parse(text) as Counts
    }
    const perSource = ((counts[day] ??= {})[source] ??= {})
    if (!(path in perSource) && Object.keys(perSource).length >= MAX_PATHS_PER_SOURCE_DAY) return
    perSource[path] = (perSource[path] ?? 0) + 1
    const written = await bucket.put(key, JSON.stringify(counts), {
      httpMetadata: { contentType: 'application/json', cacheControl: 'no-store' },
      ...(existing ? { onlyIf: { etagMatches: existing.etag } } : {}),
    })
    if (written) return
  }
}
