// Worker-level API of the delivery tool. Called from cf-worker.mjs BEFORE
// Next.js, so large uploads and downloads stream straight between the browser
// and R2 without going through the Next.js runtime (about 1 ms of CPU each).
//
// Public routes (protected by the secret code):
//   GET  /api/t/<code>/p/<idx>/<thumb|view|orig>[?dl=1]
//   GET  /api/t/<code>/zip/<part>
//   GET  /api/t/<code>/zip/sel?i=3,7,12   (photos chosen in the gallery)
//   POST /api/t/<code>/event
//   POST /api/t/<code>/checkout { kind, days | items | amount, lang }   (payments, see stripe.ts)
//   GET  /transfer/<code>?paid=<session>      (back from Stripe: confirms, then Next.js renders)
// Admin routes (admin session cookie, checked here too):
//   GET|POST            /api/admin/transfer
//   GET|PATCH|DELETE    /api/admin/transfer/<code>   (DELETE ?remove=1 also hides it)
//   POST                /api/admin/transfer/<code>/open
//   POST                /api/admin/transfer/<code>/photos/delete   { idx: [3, 7] }
//   PUT                 /api/admin/transfer/<code>/photo/<idx>/<variant>
//   POST|DELETE         /api/admin/transfer/<code>/photo/<idx>        (POST { order } = retouched photo)
//   POST                /api/admin/transfer/<code>/order/<id>/deliver (retouched photos to the client + e-mail)
//   POST                /api/admin/transfer/<code>/order/<id>/mail    (sends "ready" e-mail again)
//   POST                /api/admin/transfer/<code>/prepaid            (free order: retouching paid elsewhere)
//   GET|PUT             /api/admin/transfer-settings
//   POST                /api/admin/transfer-settings/test             (test e-mail to Yassir)
import { jwtVerify } from 'jose'
import {
  effectiveStatus,
  isLang,
  isSessionType,
  isSource,
  isValidCode,
  photoKey,
  RETOUCH_FOLDER,
  safeFileName,
  ZIP_PART_SIZE,
  type PhotoVariant,
  type TransferPhoto,
} from './config'
import {
  addEvent,
  addPrepaidOrder,
  cleanGuard,
  countOrderPhotos,
  createSession,
  deliverOrder,
  deletePhoto,
  deletePhotos,
  getOrder,
  getSession,
  listClientPhotos,
  listEvents,
  listOrders,
  listPhotos,
  listSessions,
  lookupSession,
  markDeleted,
  openAccess,
  recordMiss,
  removeSession,
  sessionsToErase,
  updateSession,
  upsertPhoto,
  type D1Like,
  type SessionPatch,
} from './db'
import { normalizeSettings, SETTINGS_KEY } from './settings'
import { mailEnabled, processMail, sendReadyMail, sendTestMail, type MailEnv } from './mail'
import { confirmReturn, createCheckout, reconcilePayments, type StripeEnv } from './stripe'
import { contentDisposition, MAX_PART_BYTES, uniqueNames, zipParts, zipStream } from './zip'

interface R2ObjectLike {
  key: string
  size: number
  body: ReadableStream<Uint8Array>
  httpEtag: string
}
interface R2BucketLike {
  get(key: string): Promise<R2ObjectLike | null>
  head(key: string): Promise<{ size: number } | null>
  put(key: string, value: ReadableStream | ArrayBuffer | string, options?: { httpMetadata?: Record<string, string> }): Promise<unknown>
  delete(keys: string | string[]): Promise<void>
  list(options: { prefix: string; cursor?: string; limit?: number }): Promise<{ objects: { key: string }[]; truncated: boolean; cursor?: string }>
}
interface DataBucketLike {
  get(key: string): Promise<{ json(): Promise<unknown> } | null>
  put(key: string, value: string, options?: { httpMetadata?: Record<string, string> }): Promise<unknown>
}
export interface TransferEnv extends StripeEnv, MailEnv {
  TRANSFERS: R2BucketLike
  TDB: D1Like
  DATA: DataBucketLike
  SESSION_SECRET?: string
}
interface Ctx {
  waitUntil(promise: Promise<unknown>): void
}

const PRIVATE_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
}
const MAX_UPLOAD: Record<PhotoVariant, number> = { orig: 80_000_000, view: 8_000_000, thumb: 2_000_000 }
const EVENT_TYPES = new Set(['open', 'save', 'review', 'offer', 'lang', 'share'])

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...PRIVATE_HEADERS },
  })
}
const notFound = () => json({ error: 'not_found' }, 404)
const tooManyTries = () => json({ error: 'too_many_tries' }, 429)

function clientIp(request: Request): string {
  return request.headers.get('CF-Connecting-IP') ?? 'unknown'
}

// Page /transfer/<code> (rendered by Next.js): counts wrong codes and blocks a
// visitor who tries too many. Returns null to let Next.js render the page.
async function guardPage(request: Request, env: TransferEnv, code: string): Promise<Response | null> {
  if (!env.TDB || !isValidCode(code)) return null
  try {
    const ip = clientIp(request)
    const { session, blocked } = await lookupSession(env.TDB, code, ip)
    if (blocked) {
      return new Response(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SabShots</title>' +
          '<body style="font-family:system-ui;padding:48px 24px;text-align:center;color:#111">' +
          '<p>Too many attempts. Please try again in an hour.</p><p>Trop d’essais. Réessayez dans une heure.</p></body>',
        { status: 429, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '3600', ...PRIVATE_HEADERS } }
      )
    }
    if (!session) await recordMiss(env.TDB, ip)
  } catch {
    // The guard must never break the page.
  }
  return null
}

async function isAdmin(request: Request, env: TransferEnv): Promise<boolean> {
  const secret = env.SESSION_SECRET ?? (globalThis as { process?: { env?: Record<string, string> } }).process?.env?.SESSION_SECRET
  if (!secret) return false
  const cookie = request.headers.get('Cookie') ?? ''
  const match = cookie.match(/(?:^|;\s*)sabshots_admin=([^;]+)/)
  if (!match) return false
  try {
    const { payload } = await jwtVerify(match[1], new TextEncoder().encode(secret))
    return Boolean(payload.email)
  } catch {
    return false
  }
}

function deviceOf(request: Request): string {
  const ua = request.headers.get('User-Agent') ?? ''
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

// Returns a Response for transfer routes, or null to let Next.js handle the request.
export async function handleTransfer(request: Request, env: TransferEnv, ctx: Ctx): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname
  const page = request.method === 'GET' ? path.match(/^\/transfer\/([^/]+)\/?$/) : null
  if (page) {
    // Back from the Stripe payment page: the gallery is extended before the
    // page renders, so the client lands straight on the open gallery.
    const paid = url.searchParams.get('paid')
    if (paid && env.TDB && isValidCode(page[1])) {
      const paidNow = await confirmReturn(env, page[1], paid).catch((err) => {
        console.error('transfer: payment confirmation failed', err)
        return false
      })
      // E-mails of the order (to Yassir and to the client), after the page.
      if (paidNow && env.DATA) ctx.waitUntil(processMail(env).catch((err) => console.error('transfer: e-mails failed', err)))
    }
    return guardPage(request, env, page[1])
  }
  if (!path.startsWith('/api/t/') && !path.startsWith('/api/admin/transfer')) return null
  if (!env.TRANSFERS || !env.TDB) return json({ error: 'storage_not_configured' }, 503)
  try {
    if (path.startsWith('/api/t/')) return await clientRoute(request, env, ctx, url)
    if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401)
    return await adminRoute(request, env, url)
  } catch (err) {
    console.error('transfer api error', err)
    return json({ error: 'server_error' }, 500)
  }
}

// ---------- client routes ----------

async function clientRoute(request: Request, env: TransferEnv, ctx: Ctx, url: URL): Promise<Response> {
  const parts = url.pathname.split('/').filter(Boolean) // api, t, code, ...
  const code = parts[2] ?? ''
  if (!isValidCode(code)) return notFound()
  const ip = clientIp(request)
  const { session, blocked } = await lookupSession(env.TDB, code, ip)
  if (blocked) return tooManyTries()
  if (!session) {
    await recordMiss(env.TDB, ip)
    return notFound()
  }
  const admin = await isAdmin(request, env)
  const status = effectiveStatus(session)
  const canView = admin || status === 'active'

  // POST /api/t/<code>/event
  if (parts[3] === 'event' && request.method === 'POST') {
    if (admin || status === 'deleted') return json({ ok: true })
    const body = (await request.json().catch(() => ({}))) as { type?: unknown; meta?: unknown; lang?: unknown }
    const type = typeof body.type === 'string' ? body.type : ''
    if (!EVENT_TYPES.has(type)) return json({ error: 'bad_event' }, 400)
    const meta = typeof body.meta === 'string' ? body.meta.slice(0, 200) : null
    const lang = isLang(body.lang) ? body.lang : null
    await addEvent(env.TDB, code, type, meta, deviceOf(request), lang)
    return json({ ok: true })
  }

  // POST /api/t/<code>/checkout : opens the Stripe payment page of an order
  // (extra days, retouching or a tip, see stripe.ts)
  if (parts[3] === 'checkout' && parts.length === 4 && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { kind?: unknown; days?: unknown; items?: unknown; amount?: unknown; lang?: unknown }
    const result = await createCheckout(env, {
      code,
      kind: body.kind,
      days: body.days,
      items: body.items,
      amount: body.amount,
      lang: body.lang,
      origin: url.origin,
      clientName: session.client_name,
      status,
      photoCount: session.photo_count,
      mail: mailEnabled(env),
    })
    if ('error' in result) return json(result, result.error === 'too_many' ? 429 : 409)
    if (!admin) {
      const lang = isLang(body.lang) ? body.lang : null
      const kind = body.kind === 'retouch' || body.kind === 'tip' ? body.kind : 'extend'
      const detail = kind === 'retouch' ? (Array.isArray(body.items) ? body.items.length : 0) : kind === 'tip' ? body.amount : body.days
      ctx.waitUntil(addEvent(env.TDB, code, 'checkout', `${kind}:${String(detail)}`, deviceOf(request), lang).catch(() => {}))
    }
    return json(result)
  }

  if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405)

  // Expired page: the small version of the cover photo stays visible, blurred
  // behind frosted glass, so the client sees what is waiting for them.
  if (!canView && status === 'grace' && parts[3] === 'p' && parts[5] === 'thumb' && parts.length === 6) {
    const cover = await env.TDB.prepare('SELECT idx FROM photos WHERE code = ?1 AND order_id IS NULL ORDER BY (idx = ?2) DESC, idx LIMIT 1')
      .bind(code, session.cover_idx ?? 0)
      .first<{ idx: number }>()
    if (cover && Number(parts[4]) === cover.idx) {
      const obj = await env.TRANSFERS.get(photoKey(code, cover.idx, 'thumb'))
      if (obj) {
        return new Response(obj.body, {
          headers: { ...PRIVATE_HEADERS, 'Content-Type': 'image/jpeg', 'Content-Length': String(obj.size), 'Cache-Control': 'private, max-age=3600' },
        })
      }
    }
  }
  if (!canView) return json({ error: 'gallery_closed' }, 403)

  // GET /api/t/<code>/p/<idx>/<variant>
  if (parts[3] === 'p' && parts.length === 6) {
    const idx = Number(parts[4])
    const variant = parts[5] as PhotoVariant
    if (!Number.isInteger(idx) || idx < 1 || !['thumb', 'view', 'orig'].includes(variant)) return notFound()
    // A retouched photo stays hidden from the client until Yassir delivers it.
    const row = await env.TDB.prepare(
      'SELECT ph.name, ph.order_id, pay.delivered_at FROM photos ph LEFT JOIN payments pay ON pay.id = ph.order_id WHERE ph.code = ?1 AND ph.idx = ?2'
    )
      .bind(code, idx)
      .first<{ name: string; order_id: string | null; delivered_at: number | null }>()
    if (!row || (!admin && row.order_id && !row.delivered_at)) return notFound()
    const obj = await env.TRANSFERS.get(photoKey(code, idx, variant))
    if (!obj) return notFound()
    const download = url.searchParams.get('dl') === '1'
    const headers: Record<string, string> = {
      ...PRIVATE_HEADERS,
      'Content-Type': 'image/jpeg',
      'Content-Length': String(obj.size),
      'Cache-Control': 'private, max-age=86400',
      ETag: obj.httpEtag,
    }
    if (download) {
      headers['Content-Disposition'] = contentDisposition(safeFileName(row.name, idx))
      if (!admin) ctx.waitUntil(addEvent(env.TDB, code, 'download', String(idx), deviceOf(request), null).catch(() => {}))
    }
    return new Response(obj.body, { headers })
  }

  // GET /api/t/<code>/zip/<part> and /api/t/<code>/zip/sel?i=3,7,12
  if (parts[3] === 'zip' && parts.length === 5) {
    const all = await listClientPhotos(env.TDB, code)
    let photos: TransferPhoto[] | undefined
    let name: string
    let meta: string
    if (parts[4] === 'sel') {
      const wanted = new Set(
        (url.searchParams.get('i') ?? '')
          .split(',')
          .map(Number)
          .filter((n) => Number.isInteger(n) && n > 0)
      )
      photos = all.filter((p) => wanted.has(p.idx))
      const bytes = photos.reduce((sum, p) => sum + p.size, 0)
      if (photos.length === 0 || photos.length !== wanted.size) return notFound()
      if (photos.length > ZIP_PART_SIZE || bytes > MAX_PART_BYTES) return json({ error: 'too_many' }, 400)
      name = `SabShots-Paris-${photos.length}-photos.zip`
      meta = `sel:${photos.length}`
    } else {
      const partNumber = Number(parts[4])
      const split = zipParts(all)
      photos = Number.isInteger(partNumber) ? split[partNumber - 1] : undefined
      if (!photos) return notFound()
      name = split.length > 1 ? `SabShots-Paris-${partNumber}-of-${split.length}.zip` : 'SabShots-Paris.zip'
      meta = `${partNumber}/${split.length}`
    }
    // Retouched photos and originals together: the retouched ones go in their
    // own folder, so they never replace the originals of the same name.
    const retouched = photos.filter((p) => p.order_id)
    const originals = photos.filter((p) => !p.order_id)
    const folder = retouched.length > 0 && originals.length > 0 ? RETOUCH_FOLDER[session.lang ?? 'en'] : null
    const named = new Map<TransferPhoto, string>()
    uniqueNames(originals).forEach((n, i) => named.set(originals[i], n))
    uniqueNames(retouched).forEach((n, i) => named.set(retouched[i], folder ? `${folder}/${n}` : n))
    const names = folder ? photos.map((p) => named.get(p)!) : uniqueNames(photos)
    const entries = photos.map((p, i) => ({
      name: names[i],
      size: p.size,
      crc32: p.crc32,
      open: async () => (await env.TRANSFERS.get(photoKey(code, p.idx, 'orig')))?.body ?? null,
    }))
    if (!admin) ctx.waitUntil(addEvent(env.TDB, code, 'zip', meta, deviceOf(request), null).catch(() => {}))
    return new Response(zipStream(entries, new Date(session.activated_at ?? session.created_at)), {
      headers: {
        ...PRIVATE_HEADERS,
        'Content-Type': 'application/zip',
        'Content-Disposition': contentDisposition(name),
        'Cache-Control': 'private, no-store',
      },
    })
  }
  return notFound()
}

// ---------- admin routes ----------

async function adminRoute(request: Request, env: TransferEnv, url: URL): Promise<Response> {
  const parts = url.pathname.split('/').filter(Boolean) // api, admin, transfer[-settings], code, ...
  const method = request.method

  // POST /api/admin/transfer-settings/test : test e-mail to Yassir
  if (parts[2] === 'transfer-settings' && parts[3] === 'test' && parts.length === 4 && method === 'POST') {
    return json({ result: await sendTestMail(env) })
  }
  if (parts[2] === 'transfer-settings' && parts.length === 3) {
    if (method === 'GET') return json({ ...normalizeSettings(await (await env.DATA.get(SETTINGS_KEY))?.json()), mailEnabled: mailEnabled(env) })
    if (method === 'PUT') {
      const settings = normalizeSettings(await request.json())
      await env.DATA.put(SETTINGS_KEY, JSON.stringify(settings), {
        httpMetadata: { contentType: 'application/json', cacheControl: 'no-store' },
      })
      return json(settings)
    }
    return json({ error: 'method_not_allowed' }, 405)
  }
  if (parts[2] !== 'transfer') return notFound()

  // /api/admin/transfer
  if (parts.length === 3) {
    if (method === 'GET') return json(await listSessions(env.TDB))
    if (method === 'POST') {
      const b = (await request.json().catch(() => ({}))) as Record<string, unknown>
      // The name can be left empty: "New delivery" opens the page right away
      // and the details are filled in while the photos upload.
      const clientName = typeof b.client_name === 'string' ? b.client_name.trim().slice(0, 80) : ''
      if (!isSessionType(b.session_type) || !isSource(b.source)) return json({ error: 'invalid' }, 400)
      const code = await createSession(env.TDB, {
        client_name: clientName,
        session_type: b.session_type,
        source: b.source,
        lang: isLang(b.lang) ? b.lang : null,
        phone: cleanPhone(b.phone),
        shoot_date: cleanDate(b.shoot_date),
      })
      return json({ code })
    }
    return json({ error: 'method_not_allowed' }, 405)
  }

  const code = parts[3]
  if (!isValidCode(code)) return notFound()
  const session = await getSession(env.TDB, code)
  if (!session) return notFound()

  // /api/admin/transfer/<code>
  if (parts.length === 4) {
    if (method === 'GET') {
      const [photos, events, orders, settings] = await Promise.all([
        listPhotos(env.TDB, code),
        listEvents(env.TDB, code),
        listOrders(env.TDB, code),
        env.DATA.get(SETTINGS_KEY).then(async (o) => normalizeSettings(await o?.json())),
      ])
      return json({ session, photos, events, orders, mail: { enabled: mailEnabled(env), notify: settings.notifyEmail !== '' } })
    }
    if (method === 'PATCH') {
      const patch = cleanPatch((await request.json().catch(() => ({}))) as Record<string, unknown>)
      if (!patch) return json({ error: 'invalid' }, 400)
      await updateSession(env.TDB, code, patch)
      return json({ session: await getSession(env.TDB, code) })
    }
    if (method === 'DELETE') {
      await eraseSession(env, code)
      if (url.searchParams.get('remove') === '1') await removeSession(env.TDB, code)
      return json({ ok: true })
    }
    return json({ error: 'method_not_allowed' }, 405)
  }

  // POST /api/admin/transfer/<code>/open : starts or extends the 7 days of access
  if (parts[4] === 'open' && parts.length === 5 && method === 'POST') {
    if (session.status === 'deleted') return json({ error: 'deleted' }, 409)
    if (session.photo_count === 0) return json({ error: 'no_photos' }, 409)
    await openAccess(env.TDB, code)
    return json({ session: await getSession(env.TDB, code) })
  }

  // POST /api/admin/transfer/<code>/prepaid : retouched photos the client
  // already paid for elsewhere (GetYourGuide...). Creates the free order of
  // this delivery, or returns it if it exists.
  if (parts[4] === 'prepaid' && parts.length === 5 && method === 'POST') {
    if (session.status === 'deleted' || session.status === 'removed') return json({ error: 'deleted' }, 409)
    const order = await addPrepaidOrder(env.TDB, code)
    return order ? json({ order }) : json({ error: 'failed' }, 500)
  }

  // POST /api/admin/transfer/<code>/order/<id>/deliver : the retouched photos
  // of the order appear in the client's gallery, and the client gets an e-mail.
  // POST /api/admin/transfer/<code>/order/<id>/mail : sends that e-mail again.
  if (parts[4] === 'order' && parts.length === 7 && method === 'POST' && (parts[6] === 'deliver' || parts[6] === 'mail')) {
    const id = parts[5]
    const order = await getOrder(env.TDB, code, id)
    if (!order || order.kind !== 'retouch') return notFound()
    if (session.status !== 'active') return json({ error: 'deleted' }, 409)
    if (parts[6] === 'deliver') {
      if ((await countOrderPhotos(env.TDB, code, id)) === 0) return json({ error: 'no_photos' }, 409)
      await deliverOrder(env.TDB, code, id)
    } else if (!order.delivered_at) return json({ error: 'not_delivered' }, 409)
    const mail = await sendReadyMail(env, code, id, parts[6] === 'mail')
    return json({ mail, order: await getOrder(env.TDB, code, id), session: await getSession(env.TDB, code) })
  }

  // POST /api/admin/transfer/<code>/photos/delete : several photos at once
  if (parts[4] === 'photos' && parts[5] === 'delete' && parts.length === 6 && method === 'POST') {
    const b = (await request.json().catch(() => ({}))) as { idx?: unknown }
    const idxs = Array.isArray(b.idx)
      ? [...new Set(b.idx.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 5000))]
      : []
    if (idxs.length === 0) return json({ error: 'invalid' }, 400)
    const keys = idxs.flatMap((idx) => (['orig', 'view', 'thumb'] as const).map((v) => photoKey(code, idx, v)))
    for (let i = 0; i < keys.length; i += 1000) await env.TRANSFERS.delete(keys.slice(i, i + 1000))
    await deletePhotos(env.TDB, code, idxs)
    return json({ ok: true })
  }

  if (parts[4] === 'photo') {
    if (session.status === 'deleted') return json({ error: 'deleted' }, 409)
    const idx = Number(parts[5])
    if (!Number.isInteger(idx) || idx < 1 || idx > 5000) return notFound()

    // PUT /api/admin/transfer/<code>/photo/<idx>/<variant> : raw JPEG body
    if (parts.length === 7 && method === 'PUT') {
      const variant = parts[6] as PhotoVariant
      if (!(variant in MAX_UPLOAD)) return notFound()
      const length = Number(request.headers.get('Content-Length'))
      if (!request.body || !Number.isFinite(length) || length < 100 || length > MAX_UPLOAD[variant]) {
        return json({ error: 'bad_size' }, 400)
      }
      const Fixed = (globalThis as unknown as { FixedLengthStream: new (n: number) => TransformStream }).FixedLengthStream
      await env.TRANSFERS.put(photoKey(code, idx, variant), request.body.pipeThrough(new Fixed(length)), {
        httpMetadata: { contentType: 'image/jpeg' },
      })
      return json({ ok: true })
    }

    if (parts.length === 6) {
      // POST /api/admin/transfer/<code>/photo/<idx> : records the photo once its 3 files are stored
      if (method === 'POST') {
        const b = (await request.json().catch(() => ({}))) as Record<string, unknown>
        const name = typeof b.name === 'string' ? b.name.slice(0, 200) : ''
        const crc32 = Number(b.crc32)
        // Retouched photo: it belongs to a paid retouching order of this delivery.
        let orderId: string | null = null
        if (b.order !== undefined && b.order !== null) {
          const order = typeof b.order === 'string' ? await getOrder(env.TDB, code, b.order) : null
          if (!order || order.kind !== 'retouch') return json({ error: 'bad_order' }, 400)
          orderId = order.id
        }
        const [orig, view, thumb] = await Promise.all(
          (['orig', 'view', 'thumb'] as const).map((v) => env.TRANSFERS.head(photoKey(code, idx, v)))
        )
        if (!name || !orig || !view || !thumb || !Number.isInteger(crc32) || crc32 < 0 || crc32 > 0xffffffff) {
          return json({ error: 'incomplete' }, 400)
        }
        await upsertPhoto(env.TDB, code, {
          idx,
          name,
          size: orig.size,
          src_size: Number.isInteger(b.srcSize) && (b.srcSize as number) > 0 && (b.srcSize as number) < 1e9 ? (b.srcSize as number) : null,
          crc32,
          width: positiveInt(b.width),
          height: positiveInt(b.height),
          order_id: orderId,
        })
        return json({ ok: true, size: orig.size })
      }
      // DELETE /api/admin/transfer/<code>/photo/<idx>
      if (method === 'DELETE') {
        await env.TRANSFERS.delete((['orig', 'view', 'thumb'] as const).map((v) => photoKey(code, idx, v)))
        await deletePhoto(env.TDB, code, idx)
        return json({ ok: true })
      }
    }
  }
  return notFound()
}

function positiveInt(v: unknown): number | null {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 && n < 100000 ? n : null
}
function cleanPhone(v: unknown): string | null {
  const digits = typeof v === 'string' ? v.replace(/\D/g, '') : ''
  return digits.length >= 6 && digits.length <= 16 ? digits : null
}
function cleanDate(v: unknown): string | null {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
}
function cleanText(v: unknown, max: number): string | null {
  if (v === null) return null
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null
}

function cleanPatch(b: Record<string, unknown>): SessionPatch | null {
  const patch: SessionPatch = {}
  if ('client_name' in b) {
    if (typeof b.client_name !== 'string') return null
    patch.client_name = b.client_name.trim().slice(0, 80)
  }
  if ('session_type' in b) {
    if (!isSessionType(b.session_type)) return null
    patch.session_type = b.session_type
  }
  if ('source' in b) {
    if (!isSource(b.source)) return null
    patch.source = b.source
  }
  if ('lang' in b) patch.lang = isLang(b.lang) ? b.lang : null
  if ('phone' in b) patch.phone = cleanPhone(b.phone)
  if ('letter' in b) patch.letter = cleanText(b.letter, 4000)
  if ('note' in b) patch.note = cleanText(b.note, 1000)
  if ('shoot_date' in b) patch.shoot_date = cleanDate(b.shoot_date)
  if ('cover_idx' in b) patch.cover_idx = positiveInt(b.cover_idx)
  return patch
}

// ---------- deletion ----------

async function eraseSession(env: TransferEnv, code: string): Promise<void> {
  let cursor: string | undefined
  do {
    const page = await env.TRANSFERS.list({ prefix: `${code}/`, cursor, limit: 1000 })
    const keys = page.objects.map((o) => o.key)
    if (keys.length > 0) await env.TRANSFERS.delete(keys)
    cursor = page.truncated ? page.cursor : undefined
  } while (cursor)
  await markDeleted(env.TDB, code)
}

// Hourly cron: confirms payments first (a client who paid and closed the page
// must never lose the photos), then erases galleries whose grace period is over.
export async function eraseExpired(env: TransferEnv): Promise<string[]> {
  if (!env.TRANSFERS || !env.TDB) return []
  await reconcilePayments(env).catch((err) => console.error('transfer: payment check failed', err))
  if (env.DATA) await processMail(env).catch((err) => console.error('transfer: e-mails failed', err))
  const codes = await sessionsToErase(env.TDB)
  for (const code of codes) await eraseSession(env, code)
  await cleanGuard(env.TDB)
  return codes
}
