// D1 queries of the delivery tool (database "sabshots-transfer", binding TDB).
import {
  ACCESS_DAYS,
  DAY,
  GRACE_DAYS,
  generateCode,
  isPrepaidOrder,
  parseItems,
  prepaidOrderId,
  RETOUCH_DELIVERY_DAYS,
  RETOUCH_KEEP_DAYS,
  type Lang,
  type PaymentKind,
  type SessionType,
  type Source,
  type TransferPhoto,
  type TransferSession,
} from './config'

// Minimal shape of the D1 binding (kept local so the global Workers types do
// not leak into the browser code of the admin).
interface D1Result<T> {
  results: T[]
}
interface D1Statement {
  bind(...values: unknown[]): D1Statement
  first<T>(): Promise<T | null>
  all<T>(): Promise<D1Result<T>>
  run(): Promise<unknown>
}
// Rows changed by a statement (D1 returns it in meta.changes).
function changes(result: unknown): number {
  return Number((result as { meta?: { changes?: number } } | null)?.meta?.changes ?? 0)
}
export interface D1Like {
  prepare(sql: string): D1Statement
  batch(statements: D1Statement[]): Promise<unknown>
}

export async function getSession(db: D1Like, code: string): Promise<TransferSession | null> {
  return db.prepare("SELECT * FROM sessions WHERE code = ? AND status != 'removed'").bind(code).first<TransferSession>()
}

// ---------- protection against guessed links ----------

const GUARD_WINDOW = 60 * 60 * 1000
export const GUARD_MAX_MISSES = 20

// Looks a code up and, in the same round trip, tells whether this visitor
// tried too many wrong codes in the last hour. Without the guard table (not
// created yet), the lookup still works.
export async function lookupSession(db: D1Like, code: string, ip: string): Promise<{ session: TransferSession | null; blocked: boolean }> {
  try {
    const [found, guard] = (await db.batch([
      db.prepare("SELECT * FROM sessions WHERE code = ? AND status != 'removed'").bind(code),
      db.prepare('SELECT misses FROM guard WHERE ip = ? AND since > ?').bind(ip, Date.now() - GUARD_WINDOW),
    ])) as [D1Result<TransferSession>, D1Result<{ misses: number }>]
    return { session: found.results[0] ?? null, blocked: (guard.results[0]?.misses ?? 0) >= GUARD_MAX_MISSES }
  } catch {
    return { session: await getSession(db, code), blocked: false }
  }
}

// Counts a wrong code for this visitor (a new one-hour window starts when the
// previous one is over).
export async function recordMiss(db: D1Like, ip: string): Promise<void> {
  const now = Date.now()
  await db
    .prepare(
      `INSERT INTO guard (ip, misses, since) VALUES (?1, 1, ?2)
       ON CONFLICT (ip) DO UPDATE SET
         misses = CASE WHEN since > ?3 THEN misses + 1 ELSE 1 END,
         since = CASE WHEN since > ?3 THEN since ELSE ?2 END`
    )
    .bind(ip, now, now - GUARD_WINDOW)
    .run()
    .catch(() => {})
}

export async function cleanGuard(db: D1Like, now = Date.now()): Promise<void> {
  await db
    .prepare('DELETE FROM guard WHERE since < ?')
    .bind(now - DAY)
    .run()
    .catch(() => {})
}

export interface SessionSummary extends TransferSession {
  opens: number
  downloads: number
  reviews: number
  offers: number
  last_open: number | null
  paid_cents: number
  retouch_qty: number // photos ordered for retouching and not delivered yet
  retouch_due: number | null // earliest due date of those orders
}

export async function listSessions(db: D1Like): Promise<SessionSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type = 'open') AS opens,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type IN ('zip', 'save', 'download')) AS downloads,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type = 'review') AS reviews,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type = 'offer') AS offers,
        (SELECT MAX(at) FROM events e WHERE e.code = s.code AND e.type = 'open') AS last_open,
        (SELECT COALESCE(SUM(amount), 0) FROM payments p WHERE p.code = s.code AND p.status = 'paid') AS paid_cents,
        (SELECT COALESCE(SUM(qty), 0) FROM payments p WHERE p.code = s.code AND p.status = 'paid' AND p.kind = 'retouch' AND p.amount > 0 AND p.delivered_at IS NULL) AS retouch_qty,
        (SELECT MIN(paid_at) + ?2 FROM payments p WHERE p.code = s.code AND p.status = 'paid' AND p.kind = 'retouch' AND p.amount > 0 AND p.delivered_at IS NULL) AS retouch_due
       FROM sessions s
       WHERE s.status != 'removed' AND (s.status != 'deleted' OR s.deleted_at > ?1)
       ORDER BY s.created_at DESC
       LIMIT 200`
    )
    .bind(Date.now() - 30 * DAY, RETOUCH_DELIVERY_DAYS * DAY)
    .all<SessionSummary>()
  return results
}

export interface NewSession {
  client_name: string
  session_type: SessionType
  source: Source
  lang: Lang | null
  phone: string | null
  shoot_date: string | null
}

export async function createSession(db: D1Like, s: NewSession): Promise<string> {
  // A collision is very unlikely, and the primary key makes it safe: removed
  // deliveries keep their row, so an old link never opens someone else's photos.
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = generateCode()
    try {
      await db
        .prepare(
          `INSERT INTO sessions (code, client_name, session_type, source, lang, phone, shoot_date, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?)`
        )
        .bind(code, s.client_name, s.session_type, s.source, s.lang, s.phone, s.shoot_date, Date.now())
        .run()
      return code
    } catch (err) {
      if (attempt === 5) throw err
    }
  }
  throw new Error('code generation failed')
}

export type SessionPatch = Partial<
  Pick<TransferSession, 'client_name' | 'session_type' | 'source' | 'lang' | 'phone' | 'letter' | 'note' | 'shoot_date' | 'cover_idx'>
>
const PATCHABLE = ['client_name', 'session_type', 'source', 'lang', 'phone', 'letter', 'note', 'shoot_date', 'cover_idx'] as const

export async function updateSession(db: D1Like, code: string, patch: SessionPatch): Promise<void> {
  const keys = PATCHABLE.filter((k) => k in patch)
  if (keys.length === 0) return
  const sql = `UPDATE sessions SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE code = ?`
  await db
    .prepare(sql)
    .bind(...keys.map((k) => patch[k] ?? null), code)
    .run()
}

// Starts (or restarts) the 7 days of access, followed by 7 days of grace.
export async function openAccess(db: D1Like, code: string, now = Date.now()): Promise<void> {
  const expires = now + ACCESS_DAYS * DAY
  await db
    .prepare(
      `UPDATE sessions SET status = 'active', activated_at = COALESCE(activated_at, ?), expires_at = ?, grace_until = ?
       WHERE code = ? AND status != 'deleted'`
    )
    .bind(now, expires, expires + GRACE_DAYS * DAY, code)
    .run()
}

export async function markDeleted(db: D1Like, code: string): Promise<void> {
  await db.batch([
    db.prepare(`UPDATE sessions SET status = 'deleted', deleted_at = ?, photo_count = 0, total_bytes = 0 WHERE code = ?`).bind(Date.now(), code),
    db.prepare('DELETE FROM photos WHERE code = ?').bind(code),
    // The client's e-mail goes with the photos.
    db.prepare('UPDATE payments SET email = NULL WHERE code = ?').bind(code),
  ])
}

// "Delete the delivery": photos already erased, personal details and history
// removed, hidden from the admin. The row stays so its code is never reused.
export async function removeSession(db: D1Like, code: string): Promise<void> {
  await db.batch([
    db
      .prepare(
        `UPDATE sessions SET status = 'removed', client_name = '', phone = NULL, letter = NULL, note = NULL,
           deleted_at = COALESCE(deleted_at, ?), photo_count = 0, total_bytes = 0
         WHERE code = ?`
      )
      .bind(Date.now(), code),
    db.prepare('DELETE FROM photos WHERE code = ?').bind(code),
    db.prepare('DELETE FROM events WHERE code = ?').bind(code),
    db.prepare('UPDATE payments SET email = NULL WHERE code = ?').bind(code),
  ])
}

export async function listPhotos(db: D1Like, code: string): Promise<TransferPhoto[]> {
  const { results } = await db
    .prepare('SELECT idx, name, size, src_size, crc32, width, height, order_id FROM photos WHERE code = ? ORDER BY idx')
    .bind(code)
    .all<TransferPhoto>()
  return results
}

// Photos the client can see: the photos of the session, plus the retouched
// photos of delivered orders (shown first). Retouched photos still being
// uploaded stay hidden until Yassir clicks "Deliver".
export async function listClientPhotos(db: D1Like, code: string): Promise<TransferPhoto[]> {
  const { results } = await db
    .prepare(
      `SELECT idx, name, size, crc32, width, height, order_id FROM photos ph
       WHERE ph.code = ?1 AND (ph.order_id IS NULL OR EXISTS (
         SELECT 1 FROM payments p WHERE p.id = ph.order_id AND p.code = ?1 AND p.status = 'paid' AND p.delivered_at IS NOT NULL))
       ORDER BY (ph.order_id IS NULL), idx`
    )
    .bind(code)
    .all<TransferPhoto>()
  return results
}

export async function upsertPhoto(db: D1Like, code: string, p: TransferPhoto): Promise<void> {
  await db.batch([
    db
      .prepare(
        `INSERT INTO photos (code, idx, name, size, src_size, crc32, width, height, order_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (code, idx) DO UPDATE SET name = excluded.name, size = excluded.size, src_size = excluded.src_size,
           crc32 = excluded.crc32, width = excluded.width, height = excluded.height, order_id = excluded.order_id`
      )
      .bind(code, p.idx, p.name, p.size, p.src_size ?? null, p.crc32, p.width, p.height, p.order_id ?? null, Date.now()),
    refreshCounts(db, code),
  ])
}

export async function deletePhoto(db: D1Like, code: string, idx: number): Promise<void> {
  await db.batch([db.prepare('DELETE FROM photos WHERE code = ? AND idx = ?').bind(code, idx), refreshCounts(db, code)])
}

// Several photos at once (selection in the admin). The cover falls back to the
// first photo when it is among them.
export async function deletePhotos(db: D1Like, code: string, idxs: number[]): Promise<void> {
  const list = JSON.stringify(idxs)
  await db.batch([
    db.prepare('DELETE FROM photos WHERE code = ?1 AND idx IN (SELECT value FROM json_each(?2))').bind(code, list),
    db.prepare('UPDATE sessions SET cover_idx = NULL WHERE code = ?1 AND cover_idx IN (SELECT value FROM json_each(?2))').bind(code, list),
    refreshCounts(db, code),
  ])
}

// photo_count: the session photos only (retouched copies are not counted
// twice); total_bytes: everything kept in storage.
function refreshCounts(db: D1Like, code: string): D1Statement {
  return db
    .prepare(
      `UPDATE sessions SET
         photo_count = (SELECT COUNT(*) FROM photos WHERE code = ?1 AND order_id IS NULL),
         total_bytes = (SELECT COALESCE(SUM(size), 0) FROM photos WHERE code = ?1)
       WHERE code = ?1`
    )
    .bind(code)
}

export interface TransferEvent {
  type: string
  meta: string | null
  device: string | null
  lang: string | null
  at: number
}

export async function addEvent(
  db: D1Like,
  code: string,
  type: string,
  meta: string | null,
  device: string | null,
  lang: string | null
): Promise<void> {
  await db
    .prepare('INSERT INTO events (code, type, meta, device, lang, at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(code, type, meta, device, lang, Date.now())
    .run()
}

export async function listEvents(db: D1Like, code: string): Promise<TransferEvent[]> {
  const { results } = await db
    .prepare('SELECT type, meta, device, lang, at FROM events WHERE code = ? ORDER BY at DESC LIMIT 300')
    .bind(code)
    .all<TransferEvent>()
  return results
}

// Sessions whose photos must be erased now: grace period over, or drafts that
// were never sent within 30 days. A gallery whose client is on the payment page
// (or paid in the last two hours, still being confirmed) is never erased, nor
// one whose retouched photos are still owed to the client.
export async function sessionsToErase(db: D1Like, now = Date.now()): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT code FROM sessions
       WHERE status NOT IN ('deleted', 'removed') AND (
         (grace_until IS NOT NULL AND grace_until < ?1) OR
         (status = 'draft' AND created_at < ?2)
       )
       AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.code = sessions.code AND p.status = 'pending' AND p.created_at > ?3)
       AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.code = sessions.code AND p.status = 'paid' AND p.kind = 'retouch'
                       AND p.amount > 0 AND p.delivered_at IS NULL AND p.paid_at > ?4)
       LIMIT 20`
    )
    .bind(now, now - 30 * DAY, now - PAYMENT_HOLD_MS, now - 60 * DAY)
    .all<{ code: string }>()
  return results.map((r) => r.code)
}

// ---------- paid extensions ----------

const PAYMENT_HOLD_MS = 2 * 60 * 60 * 1000

export interface PaymentRow {
  id: string
  code: string
  kind: PaymentKind
  days: number // extend: days bought; retouch: days the gallery stays open
  qty: number // retouch: photos to retouch
  items: string | null // retouch: JSON array of photo numbers
  amount: number
  currency: string
  status: 'pending' | 'paid' | 'expired' | 'refunded'
  created_at: number
  paid_at: number | null
  email: string | null // client's e-mail from the Stripe page
  lang: Lang | null // language of the client page when paying
  delivered_at: number | null // retouch: retouched photos delivered
  notified_at: number | null // Yassir received the order e-mail
  confirmed_at: number | null // client received the confirmation e-mail
  ready_mailed_at: number | null // retouch: client received "your photos are ready"
  reminded_at: number | null // retouch: Yassir received the reminder
}

export async function addPendingPayment(
  db: D1Like,
  p: Pick<PaymentRow, 'id' | 'code' | 'kind' | 'days' | 'qty' | 'items' | 'amount' | 'currency' | 'lang'>,
  now = Date.now()
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO payments (id, code, kind, days, qty, items, amount, currency, lang, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .bind(p.id, p.code, p.kind, p.days, p.qty, p.items, p.amount, p.currency, p.lang, now)
    .run()
}

export async function getPayment(db: D1Like, id: string): Promise<PaymentRow | null> {
  return db.prepare('SELECT * FROM payments WHERE id = ?').bind(id).first<PaymentRow>()
}

// What a gallery has already bought: the longest extension (only longer ones
// are offered next), the photos already sent to retouching and the tips.
export interface RetouchOrder {
  id: string
  qty: number
  paidAt: number
  deliveredAt: number | null
}
export interface PaidOrders {
  maxExtendDays: number
  retouched: number[]
  retouchOrders: RetouchOrder[]
  tipped: number
}

export async function paidOrders(db: D1Like, code: string): Promise<PaidOrders> {
  const { results } = await db
    .prepare(`SELECT id, kind, days, qty, items, amount, paid_at, delivered_at FROM payments WHERE code = ? AND status = 'paid' ORDER BY paid_at`)
    .bind(code)
    .all<Pick<PaymentRow, 'id' | 'kind' | 'days' | 'qty' | 'items' | 'amount' | 'paid_at' | 'delivered_at'>>()
  const out: PaidOrders = { maxExtendDays: 0, retouched: [], retouchOrders: [], tipped: 0 }
  const retouched = new Set<number>()
  for (const r of results) {
    if (r.kind === 'extend') out.maxExtendDays = Math.max(out.maxExtendDays, r.days)
    else if (r.kind === 'tip') out.tipped += r.amount
    else if (r.kind === 'retouch') {
      if (isPrepaidOrder(r.id) && !r.delivered_at) continue // the client sees it once delivered
      out.retouchOrders.push({ id: r.id, qty: r.qty, paidAt: r.paid_at ?? 0, deliveredAt: r.delivered_at })
      for (const idx of parseItems(r.items)) retouched.add(idx)
    }
  }
  out.retouched = [...retouched].sort((a, b) => a - b)
  return out
}

// Orders of a gallery for the admin: paid ones, and refunded ones for the record.
export async function listOrders(db: D1Like, code: string): Promise<PaymentRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM payments WHERE code = ? AND status IN ('paid', 'refunded') ORDER BY paid_at DESC`)
    .bind(code)
    .all<PaymentRow>()
  return results
}


// Retouched photos already paid elsewhere (GetYourGuide...): the free order of
// this delivery, created once. Born paid, with every e-mail of an order marked
// as done (there is no client e-mail and nothing to remind).
export async function addPrepaidOrder(db: D1Like, code: string, now = Date.now()): Promise<PaymentRow | null> {
  const id = prepaidOrderId(code)
  await db
    .prepare(
      `INSERT OR IGNORE INTO payments (id, code, kind, days, qty, items, amount, currency, lang, status, created_at, paid_at, notified_at, confirmed_at, reminded_at)
       VALUES (?1, ?2, 'retouch', 0, 0, NULL, 0, 'eur', NULL, 'paid', ?3, ?3, ?3, ?3, ?3)`
    )
    .bind(id, code, now)
    .run()
  return getOrder(db, code, id)
}

// Payment pages opened for this gallery in the last hour (simple flood guard).
export async function recentCheckouts(db: D1Like, code: string, now = Date.now()): Promise<number> {
  const row = await db
    .prepare('SELECT COUNT(*) AS n FROM payments WHERE code = ? AND created_at > ?')
    .bind(code, now - 60 * 60 * 1000)
    .first<{ n: number }>()
  return row?.n ?? 0
}

// Pending payments the hourly check must look at again (at most ten days old:
// a few payment methods take days to confirm).
export async function pendingPayments(db: D1Like, now = Date.now()): Promise<PaymentRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM payments WHERE status = 'pending' AND created_at > ? AND created_at < ? ORDER BY created_at LIMIT 20`)
    .bind(now - 10 * DAY, now - 60 * 1000)
    .all<PaymentRow>()
  return results
}

export async function expireStalePayments(db: D1Like, now = Date.now()): Promise<void> {
  await db
    .prepare(`UPDATE payments SET status = 'expired' WHERE status = 'pending' AND created_at < ?`)
    .bind(now - 10 * DAY)
    .run()
    .catch(() => {})
}

export async function markPaymentExpired(db: D1Like, id: string): Promise<void> {
  await db.prepare(`UPDATE payments SET status = 'expired' WHERE id = ? AND status = 'pending'`).bind(id).run()
}

// Applies a confirmed payment, once. In one transaction: the event for the
// admin, the gallery dates, then the payment marked as paid. Every step only
// runs while the payment is still pending, so a second confirmation (page
// reload, hourly check) changes nothing.
// - extend: the days are added to the current end date when the link is
//   still open, or start now when it has expired.
// - retouch: the gallery stays open at least "days" from now, so Yassir can
//   add the retouched photos and the client can download them.
// - tip: nothing to change.
// A gallery erased in the meantime (should never happen, see sessionsToErase)
// gets an "..._orphan" event so Yassir can refund the client.
// Returns true when this call is the one that marked the payment as paid
// (the e-mails are sent once, after it).
export async function applyPayment(db: D1Like, id: string, email: string | null = null, now = Date.now()): Promise<boolean> {
  const pending = `EXISTS (SELECT 1 FROM payments WHERE id = ?1 AND status = 'pending')`
  const live = `EXISTS (SELECT 1 FROM sessions s WHERE s.code = payments.code AND s.status = 'active')`
  const kindIs = (k: PaymentKind) => `(SELECT kind FROM payments WHERE id = ?1) = '${k}'`
  const days = `(SELECT days FROM payments WHERE id = ?1)`
  const code = `(SELECT code FROM payments WHERE id = ?1)`
  const results = (await db.batch([
    db
      .prepare(
        `INSERT INTO events (code, type, meta, device, lang, at)
         SELECT code,
           CASE kind WHEN 'tip' THEN 'tip' ELSE kind || CASE WHEN ${live} THEN '' ELSE '_orphan' END END,
           CASE kind WHEN 'retouch' THEN qty || '|' || amount WHEN 'tip' THEN CAST(amount AS TEXT) ELSE days || '|' || amount END,
           NULL, NULL, ?2
         FROM payments WHERE id = ?1 AND status = 'pending'`
      )
      .bind(id, now),
    db
      .prepare(
        `UPDATE sessions SET
           expires_at = MAX(?2, COALESCE(expires_at, ?2)) + ${days} * ?3,
           grace_until = MAX(?2, COALESCE(expires_at, ?2)) + ${days} * ?3 + ?4
         WHERE status = 'active' AND code = ${code} AND ${kindIs('extend')} AND ${pending}`
      )
      .bind(id, now, DAY, GRACE_DAYS * DAY),
    db
      .prepare(
        `UPDATE sessions SET
           expires_at = MAX(COALESCE(expires_at, 0), ?2 + ${days} * ?3),
           grace_until = MAX(COALESCE(expires_at, 0), ?2 + ${days} * ?3) + ?4
         WHERE status = 'active' AND code = ${code} AND ${kindIs('retouch')} AND ${pending}`
      )
      .bind(id, now, DAY, GRACE_DAYS * DAY),
    db
      .prepare(`UPDATE payments SET status = 'paid', paid_at = ?2, email = COALESCE(?3, email) WHERE id = ?1 AND status = 'pending'`)
      .bind(id, now, cleanEmail(email)),
  ])) as unknown[]
  return changes(results[3]) === 1
}

export function cleanEmail(v: unknown): string | null {
  const email = typeof v === 'string' ? v.trim().toLowerCase() : ''
  return email.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/.test(email) ? email : null
}

// ---------- retouched photos ----------

// Marks a retouching order as delivered: its retouched photos become visible
// to the client, and the gallery stays open at least RETOUCH_KEEP_DAYS more so
// they have time to download them. Retouching already paid elsewhere (prepaid
// order, amount 0) keeps the end date of the gallery unchanged, as Yassir asked.
// Delivering again changes nothing.
export async function deliverOrder(db: D1Like, code: string, id: string, now = Date.now()): Promise<boolean> {
  const results = (await db.batch([
    db
      .prepare(
        `UPDATE sessions SET
           expires_at = MAX(COALESCE(expires_at, 0), ?3 + ?4),
           grace_until = MAX(COALESCE(expires_at, 0), ?3 + ?4) + ?5
         WHERE code = ?1 AND status = 'active'
           AND EXISTS (SELECT 1 FROM payments WHERE id = ?2 AND code = ?1 AND kind = 'retouch' AND status = 'paid' AND amount > 0 AND delivered_at IS NULL)`
      )
      .bind(code, id, now, RETOUCH_KEEP_DAYS * DAY, GRACE_DAYS * DAY),
    db
      .prepare(
        `INSERT INTO events (code, type, meta, device, lang, at)
         SELECT code, 'retouch_delivered', (SELECT COUNT(*) FROM photos WHERE code = ?1 AND order_id = ?2) || '|' || qty, NULL, NULL, ?3
         FROM payments WHERE id = ?2 AND code = ?1 AND kind = 'retouch' AND status = 'paid' AND delivered_at IS NULL`
      )
      .bind(code, id, now),
    db
      .prepare(`UPDATE payments SET delivered_at = ?3 WHERE id = ?2 AND code = ?1 AND kind = 'retouch' AND status = 'paid' AND delivered_at IS NULL`)
      .bind(code, id, now),
  ])) as unknown[]
  return changes(results[2]) === 1
}

// ---------- e-mails after a payment ----------

export type MailStep = 'notified_at' | 'confirmed_at' | 'ready_mailed_at' | 'reminded_at'

// Takes the right to send one e-mail of an order, so two runs at the same
// time (page return and hourly check) never send it twice. Released if the
// sending fails, so the next run tries again.
export async function claimMail(db: D1Like, id: string, step: MailStep, now = Date.now()): Promise<boolean> {
  return changes(await db.prepare(`UPDATE payments SET ${step} = ?2 WHERE id = ?1 AND ${step} IS NULL`).bind(id, now).run()) === 1
}
export async function releaseMail(db: D1Like, id: string, step: MailStep): Promise<void> {
  await db.prepare(`UPDATE payments SET ${step} = NULL WHERE id = ?1`).bind(id).run()
}

// Orders with an e-mail still to send: recent payments not announced yet,
// delivered retouching whose client was not told, and retouching due within a
// day (reminder for Yassir). Old orders are left alone, so turning e-mails on
// later never sends a pile of stale messages.
export async function mailQueue(db: D1Like, now = Date.now()): Promise<PaymentRow[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM payments WHERE status = 'paid' AND amount > 0 AND (
         (paid_at > ?1 AND (notified_at IS NULL OR (confirmed_at IS NULL AND kind != 'tip'))) OR
         (kind = 'retouch' AND delivered_at > ?1 AND ready_mailed_at IS NULL) OR
         (kind = 'retouch' AND delivered_at IS NULL AND reminded_at IS NULL AND paid_at < ?2 AND paid_at > ?3)
       )
       ORDER BY paid_at DESC LIMIT 50`
    )
    .bind(now - 2 * DAY, now - (RETOUCH_DELIVERY_DAYS - 1) * DAY, now - 30 * DAY)
    .all<PaymentRow>()
  return results
}

// Retouched photos uploaded for an order.
export async function countOrderPhotos(db: D1Like, code: string, id: string): Promise<number> {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM photos WHERE code = ? AND order_id = ?').bind(code, id).first<{ n: number }>()
  return row?.n ?? 0
}

export async function getOrder(db: D1Like, code: string, id: string): Promise<PaymentRow | null> {
  return db.prepare(`SELECT * FROM payments WHERE id = ? AND code = ? AND status = 'paid'`).bind(id, code).first<PaymentRow>()
}
