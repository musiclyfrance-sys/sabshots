// Upload queue of the admin, shared by every admin page. It lives in the
// page's JavaScript memory instead of a React component, so photos keep being
// compressed and sent while Yassir opens another delivery, the settings or
// another application. Only closing or reloading the tab stops it, and the
// browser asks before doing so.
//
// One "lane" per uploader: the photos of a delivery, or the retouched photos of
// one paid order. Photos are numbered per delivery, across its lanes.

import { compressionSupported, poolSize } from './compress'
import { AuthError, isJpeg, uploadPhoto } from './upload'

const CONCURRENCY = 3 // without compression
const COMPRESS_KEY = 'sabshots-transfer-compress'
const COMPRESS_EVENT = 'sabshots-transfer-compress'
const PROGRESS_EVERY_MS = 150 // screen refresh of the progress bars

export interface UploadedPhoto {
  idx: number
  name: string
  size: number // bytes stored (compressed file, or the original)
  srcSize: number // bytes of the file chosen by Yassir
  width: number
  height: number
}

export interface QueueItem {
  key: string
  file: File
  idx: number
  status: 'waiting' | 'working' | 'done' | 'error'
  progress: number
  outSize?: number
  error?: string
}

export interface Lane {
  id: string
  code: string
  order: string | null
  label: string // client's name, shown in the indicator
  items: QueueItem[]
  startedAt: number
  finishedAt: number | null
  notice: string
  dismissed: boolean // panel of the other admin pages closed for this batch
}

export type QueueEvent =
  | { type: 'photo'; lane: string; code: string; order: string | null; photo: UploadedPhoto }
  | { type: 'finished'; lane: string; code: string; order: string | null }

export interface AddOptions {
  code: string
  order: string | null
  label: string
  existing: { idx: number; name: string; size: number; src_size?: number | null }[]
  maxIdx: number
}

export const laneId = (code: string, order: string | null) => `${code}:${order ?? ''}`

// ---------- "Compress before sending" box, remembered in this browser ----------

export const compressOn = () => compressionSupported() && window.localStorage.getItem(COMPRESS_KEY) !== 'off'

export function onCompressChange(cb: () => void): () => void {
  window.addEventListener(COMPRESS_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(COMPRESS_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

export function setCompressOn(on: boolean): void {
  window.localStorage.setItem(COMPRESS_KEY, on ? 'on' : 'off')
  window.dispatchEvent(new Event(COMPRESS_EVENT))
}

// ---------- state ----------

let lanes: ReadonlyMap<string, Lane> = new Map()
const EMPTY: ReadonlyMap<string, Lane> = new Map()
const listeners = new Set<() => void>()
const eventListeners = new Set<(e: QueueEvent) => void>()
const reserved = new Map<string, number>() // highest photo number given out, per delivery
let running = 0
let refreshTimer: ReturnType<typeof setTimeout> | undefined

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getLanes = (): ReadonlyMap<string, Lane> => lanes
export const getServerLanes = (): ReadonlyMap<string, Lane> => EMPTY

export function listen(listener: (e: QueueEvent) => void): () => void {
  eventListeners.add(listener)
  return () => eventListeners.delete(listener)
}

function notify(): void {
  if (refreshTimer !== undefined) {
    clearTimeout(refreshTimer)
    refreshTimer = undefined
  }
  listeners.forEach((l) => l())
  showInTitle()
}

// Progress events arrive many times a second: the screen follows a few times a second.
function notifySoon(): void {
  if (refreshTimer === undefined) refreshTimer = setTimeout(notify, PROGRESS_EVERY_MS)
}

function emit(e: QueueEvent): void {
  eventListeners.forEach((l) => {
    try {
      l(e)
    } catch {
      // A page that fails to show a photo must not stop the queue.
    }
  })
}

function setLane(id: string, patch: (lane: Lane) => Lane): Lane | null {
  const lane = lanes.get(id)
  if (!lane) return null
  const next = patch(lane)
  const copy = new Map(lanes)
  copy.set(id, next)
  lanes = copy
  return next
}

function patchItem(laneKey: string, itemKey: string, patch: Partial<QueueItem>): void {
  setLane(laneKey, (l) => ({ ...l, items: l.items.map((i) => (i.key === itemKey ? { ...i, ...patch } : i)) }))
}

const isActive = (l: Lane) => l.items.some((i) => i.status === 'waiting' || i.status === 'working')
export const anyActive = (all: ReadonlyMap<string, Lane>) => [...all.values()].some(isActive)

// ---------- adding files ----------

export function addFiles(opts: AddOptions, list: File[]): void {
  watchNetwork()
  const id = laneId(opts.code, opts.order)
  if (!lanes.has(id)) {
    const copy = new Map(lanes)
    copy.set(id, { id, code: opts.code, order: opts.order, label: opts.label, items: [], startedAt: 0, finishedAt: null, notice: '', dismissed: false })
    lanes = copy
  }
  const lane = lanes.get(id)!
  const sameDelivery = [...lanes.values()].filter((l) => l.code === opts.code)

  const jpegs = list
    .filter((f) => f.size > 0 && isJpeg(f))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  const key = (i: QueueItem) => `${i.file.name}:${i.file.size}`
  const sent = new Set([
    ...opts.existing.map((p) => `${p.name}:${p.src_size ?? p.size}`),
    ...lane.items.filter((i) => i.status === 'done').map(key),
  ])
  const queued = new Set(lane.items.filter((i) => i.status === 'waiting' || i.status === 'working').map(key))
  let nextIdx =
    Math.max(
      opts.maxIdx,
      reserved.get(opts.code) ?? 0,
      ...opts.existing.map((p) => p.idx),
      ...sameDelivery.flatMap((l) => l.items.map((i) => i.idx))
    ) + 1
  const fresh: QueueItem[] = []
  let duplicates = 0
  let pending = 0
  for (const f of jpegs) {
    const k = `${f.name}:${f.size}`
    if (sent.has(k)) {
      duplicates += 1
      continue
    }
    if (queued.has(k)) {
      pending += 1
      continue
    }
    queued.add(k)
    fresh.push({ key: `${nextIdx}-${f.name}`, file: f, idx: nextIdx, status: 'waiting', progress: 0 })
    nextIdx += 1
  }
  reserved.set(opts.code, Math.max(reserved.get(opts.code) ?? 0, nextIdx - 1))

  const ignored = list.filter((f) => f.size > 0 && !isJpeg(f)).length
  const parts: string[] = []
  if (duplicates) parts.push(`${duplicates} photo${duplicates > 1 ? 's' : ''} déjà envoyée${duplicates > 1 ? 's' : ''}, ignorée${duplicates > 1 ? 's' : ''}.`)
  if (pending) parts.push(`${pending} photo${pending > 1 ? 's' : ''} déjà en cours d'envoi, ignorée${pending > 1 ? 's' : ''}.`)
  if (ignored) parts.push(`${ignored} fichier${ignored > 1 ? 's' : ''} non JPEG ignoré${ignored > 1 ? 's' : ''}.`)

  setLane(id, (l) => {
    const idle = !isActive(l)
    return {
      ...l,
      label: opts.label,
      notice: parts.join(' '),
      // A new batch starts a new progress bar; failed photos stay listed.
      items: fresh.length && idle ? [...l.items.filter((i) => i.status !== 'done'), ...fresh] : [...l.items, ...fresh],
      startedAt: fresh.length && idle ? Date.now() : l.startedAt,
      finishedAt: fresh.length ? null : l.finishedAt,
      dismissed: fresh.length ? false : l.dismissed,
    }
  })
  notify()
  if (fresh.length) pump()
}

export function retryFailed(id: string): void {
  setLane(id, (l) => ({
    ...l,
    finishedAt: null,
    dismissed: false,
    items: l.items.map((i) => (i.status === 'error' ? { ...i, status: 'waiting', progress: 0, error: undefined } : i)),
  }))
  notify()
  pump()
}

// The cross of the progress panel: hidden until the next photos are added.
export function dismiss(ids: string[]): void {
  for (const id of ids) setLane(id, (l) => ({ ...l, dismissed: true }))
  notify()
}

// ---------- sending ----------

function nextWaiting(): { lane: Lane; item: QueueItem } | null {
  for (const lane of lanes.values()) {
    const item = lane.items.find((i) => i.status === 'waiting')
    if (item) return { lane, item }
  }
  return null
}

function pump(): void {
  const squeeze = compressOn()
  // With compression: one photo per compression worker, plus two being sent.
  const limit = squeeze ? poolSize() + 2 : CONCURRENCY
  while (running < limit) {
    const next = nextWaiting()
    if (!next) break
    const { lane, item } = next
    running += 1
    patchItem(lane.id, item.key, { status: 'working', progress: 0, error: undefined })
    uploadPhoto(
      lane.code,
      item.idx,
      item.file,
      (p) => {
        patchItem(lane.id, item.key, { progress: p })
        notifySoon()
      },
      lane.order,
      squeeze
    )
      .then((res) => {
        patchItem(lane.id, item.key, { status: 'done', progress: 1, outSize: res.size })
        emit({ type: 'photo', lane: lane.id, code: lane.code, order: lane.order, photo: { idx: item.idx, name: item.file.name, ...res } })
      })
      .catch((err: unknown) => {
        if (err instanceof AuthError) return sessionLost()
        patchItem(lane.id, item.key, { status: 'error', error: err instanceof Error ? err.message : 'Erreur' })
      })
      .finally(() => {
        running -= 1
        pump()
        const now = lanes.get(lane.id)
        if (now && !isActive(now) && now.finishedAt === null) {
          setLane(lane.id, (l) => ({ ...l, finishedAt: Date.now() }))
          emit({ type: 'finished', lane: lane.id, code: lane.code, order: lane.order })
        }
        notify()
        guard()
      })
  }
  notify()
  guard()
}

// The admin session ended (logout, or more than 7 days): nothing more can be
// sent. Back to the login page; dropping the folder again afterwards resumes.
function sessionLost(): void {
  const copy = new Map<string, Lane>()
  for (const [id, l] of lanes) {
    copy.set(id, { ...l, items: l.items.map((i) => (i.status === 'waiting' ? { ...i, status: 'error', error: 'Session expirée' } : i)) })
  }
  lanes = copy
  unguard()
  window.location.replace(`${window.location.origin}/admin/login`)
}

// ---------- keeping the page alive while sending ----------

let guarded = false
let screenLock: WakeLockSentinel | null = null
let releaseWebLock: (() => void) | null = null
// One lock per tab: a lock shared by two admin tabs would leave the second one waiting, unprotected.
const LOCK_NAME = `sabshots-upload-${Math.random().toString(36).slice(2)}`
let titleBase: string | null = null
let titleShown = ''
let networkWatched = false

const warnBeforeLeaving = (e: BeforeUnloadEvent) => e.preventDefault()

async function lockScreen(): Promise<void> {
  // The screen lock is dropped by the browser when the page is hidden; it is
  // asked again each time the page comes back.
  if (!guarded || document.visibilityState !== 'visible' || (screenLock && !screenLock.released)) return
  try {
    screenLock = (await navigator.wakeLock?.request('screen')) ?? null
  } catch {
    screenLock = null
  }
}

const onVisible = () => void lockScreen()

function guard(): void {
  const active = anyActive(lanes)
  if (active && !guarded) {
    guarded = true
    window.addEventListener('beforeunload', warnBeforeLeaving)
    document.addEventListener('visibilitychange', onVisible)
    void lockScreen()
    // While this tab holds a Web Lock, Chrome does not freeze it in the background.
    navigator.locks
      ?.request(LOCK_NAME, () => (guarded ? new Promise<void>((resolve) => (releaseWebLock = resolve)) : undefined))
      .catch(() => {})
    showInTitle()
  } else if (!active && guarded) {
    unguard()
  }
}

function unguard(): void {
  if (!guarded) return
  guarded = false
  window.removeEventListener('beforeunload', warnBeforeLeaving)
  document.removeEventListener('visibilitychange', onVisible)
  void screenLock?.release().catch(() => {})
  screenLock = null
  releaseWebLock?.()
  releaseWebLock = null
  if (titleBase !== null && document.title === titleShown) document.title = titleBase
  titleBase = null
  titleShown = ''
}

// Progress in the tab title, like "(42 %) SabShots Admin". Safari keeps running
// a hidden tab whose title changes, instead of pausing it after a few minutes,
// and Chrome does not unload it to save memory.
function showInTitle(): void {
  if (!guarded) return
  let total = 0
  let sent = 0
  for (const l of lanes.values()) {
    if (!isActive(l)) continue
    for (const i of l.items) {
      total += i.file.size
      sent += i.file.size * i.progress
    }
  }
  if (!total) return
  if (document.title !== titleShown) titleBase = document.title // a new page set its own title
  titleShown = `(${Math.floor((sent / total) * 100)} %) ${titleBase}`
  if (document.title !== titleShown) document.title = titleShown
}

// Back on the network (Wi-Fi back, Mac out of sleep): the photos that failed
// meanwhile are sent again without a click.
function watchNetwork(): void {
  if (networkWatched) return
  networkWatched = true
  window.addEventListener('online', () => {
    for (const l of lanes.values()) if (l.items.some((i) => i.status === 'error')) retryFailed(l.id)
  })
}
