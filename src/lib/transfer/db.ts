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
  return db.prepare('SELECT * FROM sessions WHERE code = ?').bind(code).first<TransferSession>()
}

export interface SessionSummary extends TransferSession {
  opens: number
  downloads: number
  reviews: number
  offers: number
  last_open: number | null
}

export async function listSessions(db: D1Like): Promise<SessionSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type = 'open') AS opens,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type IN ('zip', 'save', 'download')) AS downloads,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type = 'review') AS reviews,
        (SELECT COUNT(*) FROM events e WHERE e.code = s.code AND e.type = 'offer') AS offers,
        (SELECT MAX(at) FROM events e WHERE e.code = s.code AND e.type = 'open') AS last_open
       FROM sessions s
       WHERE s.status != 'deleted' OR s.deleted_at > ?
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
  // A collision is astronomically unlikely, but the primary key makes it safe.
  for (let attempt = 0; attempt < 3; attempt++) {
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
      if (attempt === 2) throw err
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
// were never sent within 30 days.
export async function sessionsToErase(db: D1Like, now = Date.now()): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT code FROM sessions
       WHERE status != 'deleted' AND (
         (grace_until IS NOT NULL AND grace_until < ?) OR
         (status = 'draft' AND created_at < ?)
       )
       LIMIT 20`
    )
    .bind(now, now - 30 * DAY)
    .all<{ code: string }>()
  return results.map((r) => r.code)
}
