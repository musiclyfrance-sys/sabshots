// D1 queries of the delivery tool (database "sabshots-transfer", binding TDB).
import {
  ACCESS_DAYS,
  DAY,
  GRACE_DAYS,
  generateCode,
  type Lang,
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
        (SELECT COALESCE(SUM(amount), 0) FROM payments p WHERE p.code = s.code AND p.status = 'paid') AS paid_cents
       FROM sessions s
       WHERE s.status != 'removed' AND (s.status != 'deleted' OR s.deleted_at > ?)
       ORDER BY s.created_at DESC
       LIMIT 200`
    )
    .bind(Date.now() - 30 * DAY)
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
  ])
}

export async function listPhotos(db: D1Like, code: string): Promise<TransferPhoto[]> {
  const { results } = await db
    .prepare('SELECT idx, name, size, crc32, width, height FROM photos WHERE code = ? ORDER BY idx')
    .bind(code)
    .all<TransferPhoto>()
  return results
}

export async function upsertPhoto(db: D1Like, code: string, p: TransferPhoto): Promise<void> {
  await db.batch([
    db
      .prepare(
        `INSERT INTO photos (code, idx, name, size, crc32, width, height, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (code, idx) DO UPDATE SET name = excluded.name, size = excluded.size, crc32 = excluded.crc32,
           width = excluded.width, height = excluded.height`
      )
      .bind(code, p.idx, p.name, p.size, p.crc32, p.width, p.height, Date.now()),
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

function refreshCounts(db: D1Like, code: string): D1Statement {
  return db
    .prepare(
      `UPDATE sessions SET
         photo_count = (SELECT COUNT(*) FROM photos WHERE code = ?1),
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
// (or paid in the last two hours, still being confirmed) is never erased.
export async function sessionsToErase(db: D1Like, now = Date.now()): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT code FROM sessions
       WHERE status NOT IN ('deleted', 'removed') AND (
         (grace_until IS NOT NULL AND grace_until < ?1) OR
         (status = 'draft' AND created_at < ?2)
       )
       AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.code = sessions.code AND p.status = 'pending' AND p.created_at > ?3)
       LIMIT 20`
    )
    .bind(now, now - 30 * DAY, now - PAYMENT_HOLD_MS)
    .all<{ code: string }>()
  return results.map((r) => r.code)
}

// ---------- paid extensions ----------

const PAYMENT_HOLD_MS = 2 * 60 * 60 * 1000

export interface PaymentRow {
  id: string
  code: string
  days: number
  amount: number
  currency: string
  status: 'pending' | 'paid' | 'expired'
  created_at: number
  paid_at: number | null
}

export async function addPendingPayment(
  db: D1Like,
  p: Pick<PaymentRow, 'id' | 'code' | 'days' | 'amount' | 'currency'>,
  now = Date.now()
): Promise<void> {
  await db
    .prepare(`INSERT INTO payments (id, code, days, amount, currency, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)`)
    .bind(p.id, p.code, p.days, p.amount, p.currency, now)
    .run()
}

export async function getPayment(db: D1Like, id: string): Promise<PaymentRow | null> {
  return db.prepare('SELECT * FROM payments WHERE id = ?').bind(id).first<PaymentRow>()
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
// admin, the new end date, then the payment marked as paid. Every step only
// runs while the payment is still pending, so a second confirmation (page
// reload, hourly check) changes nothing. The days are added to the current
// end date when the link is still open, or start now when it has expired.
// A gallery erased in the meantime (should never happen, see sessionsToErase)
// gets an "extend_orphan" event so Yassir can refund the client.
export async function applyPayment(db: D1Like, id: string, now = Date.now()): Promise<void> {
  const pending = `EXISTS (SELECT 1 FROM payments WHERE id = ?1 AND status = 'pending')`
  const live = `EXISTS (SELECT 1 FROM sessions s WHERE s.code = payments.code AND s.status = 'active')`
  await db.batch([
    db
      .prepare(
        `INSERT INTO events (code, type, meta, device, lang, at)
         SELECT code, CASE WHEN ${live} THEN 'extend' ELSE 'extend_orphan' END, days || '|' || amount, NULL, NULL, ?2
         FROM payments WHERE id = ?1 AND status = 'pending'`
      )
      .bind(id, now),
    db
      .prepare(
        `UPDATE sessions SET
           expires_at = MAX(?2, COALESCE(expires_at, ?2)) + (SELECT days FROM payments WHERE id = ?1) * ?3,
           grace_until = MAX(?2, COALESCE(expires_at, ?2)) + (SELECT days FROM payments WHERE id = ?1) * ?3 + ?4
         WHERE status = 'active' AND code = (SELECT code FROM payments WHERE id = ?1) AND ${pending}`
      )
      .bind(id, now, DAY, GRACE_DAYS * DAY),
    db.prepare(`UPDATE payments SET status = 'paid', paid_at = ?2 WHERE id = ?1 AND status = 'pending'`).bind(id, now),
  ])
}
