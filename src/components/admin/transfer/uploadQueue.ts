// Upload queue of the admin, shared by every admin page. It lives in the
// page's JavaScript memory instead of a React component, so photos keep being
// compressed and sent while Yassir opens another delivery, the settings or
// another application. Only closing or reloading the tab stops it, and the
// browser asks before doing so.
//
// One "lane" per uploader: the photos of a delivery, or the retouched photos of
// one paid order. Photos are numbered per delivery, across its lanes.

import { compressionSupported, poolSize } from './compress'
import { AuthError, Cancelled, isJpeg, NetworkError, uploadPhoto } from './upload'

const CONCURRENCY = 3 // without compression
const COMPRESS_KEY = 'sabshots-transfer-compress'
const COMPRESS_EVENT = 'sabshots-transfer-compress'
const PROGRESS_EVERY_MS = 150 // screen refresh of the progress bars
const SHOW_DONE_MS = 8000 // how long the panel says "sent" before going away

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
  retry?: boolean // failed on the network: sent again when the connection comes back
}

export interface Lane {
  id: string
  code: string
  order: string | null
  label: string // client's name, shown in the panel of the other admin pages
  items: QueueItem[]
  gen: number // new each time the lane is made: late answers for a forgotten lane are ignored
  runStart: number | null // when the first photo of this run went out, for the time left
  runBytes: number // bytes already sent at that moment
  finishedAt: number | null
  recent: boolean // finished less than SHOW_DONE_MS ago
  notice: string
  dismissed: boolean // panel closed with its cross, until the next photos are added
}

export type QueueEvent =
  | { type: 'photo'; lane: string; code: string; order: string | null; photo: UploadedPhoto }
  | { type: 'finished'; lane: string; code: string; order: string | null }

export interface AddOptions {
  code: string
  order: string | null
  label: string
  existing: { idx: number; name: string; size: number; src_size?: number | null }[] // photos on the server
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
let generation = 0
let lastOnline = 0 // last time the connection came back
let stopped = false // the session ended: the page is going back to the login page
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

export const isActive = (l: Lane) => l.items.some((i) => i.status === 'waiting' || i.status === 'working')
export const anyActive = (all: ReadonlyMap<string, Lane>) => [...all.values()].some(isActive)
export const laneActive = (id: string) => {
  const lane = lanes.get(id)
  return lane ? isActive(lane) : false
}

// Photos reset or removed during a run: the time left is measured again from
// now, on what is left to send.
const rebased = (l: Lane): Lane => (l.runStart === null ? l : { ...l, runStart: Date.now(), runBytes: progressOf(l).sent })

export function progressOf(lane: Lane): { total: number; sent: number; fraction: number } {
  let total = 0
  let sent = 0
  for (const i of lane.items) {
    total += i.file.size
    sent += i.file.size * i.progress
  }
  return { total, sent, fraction: total ? sent / total : 0 }
}

// ---------- adding files ----------

const fileKey = (f: File) => `${f.name}:${f.size}`

export function addFiles(opts: AddOptions, list: File[]): void {
  if (stopped) return
  watchNetwork()
  const id = laneId(opts.code, opts.order)
  if (!lanes.has(id)) {
    const copy = new Map(lanes)
    copy.set(id, {
      id,
      code: opts.code,
      order: opts.order,
      label: opts.label,
      items: [],
      gen: ++generation,
      runStart: null,
      runBytes: 0,
      finishedAt: null,
      recent: false,
      notice: '',
      dismissed: false,
    })
    lanes = copy
  }
  const lane = lanes.get(id)!
  const sameDelivery = [...lanes.values()].filter((l) => l.code === opts.code)

  const jpegs = list
    .filter((f) => f.size > 0 && isJpeg(f))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  // On the server, or sent by this lane: dropping the folder again never sends a
  // photo twice. A photo deleted from the gallery leaves both (forgetPhotos), so
  // it can be sent again.
  const sent = new Set([
    ...opts.existing.map((p) => `${p.name}:${p.src_size ?? p.size}`),
    ...lane.items.filter((i) => i.status === 'done').map((i) => fileKey(i.file)),
  ])
  const queued = new Set(lane.items.filter((i) => i.status === 'waiting' || i.status === 'working').map((i) => fileKey(i.file)))
  // A photo that failed keeps its number when it is dropped again, so it never
  // ends up twice in the gallery.
  const failed = new Map(lane.items.filter((i) => i.status === 'error').map((i) => [fileKey(i.file), i.key]))
  const revived = new Map<string, File>() // item key, file dropped again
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
    const k = fileKey(f)
    if (sent.has(k)) {
      duplicates += 1
      continue
    }
    if (queued.has(k)) {
      pending += 1
      continue
    }
    queued.add(k)
    const again = failed.get(k)
    if (again) {
      revived.set(again, f)
      continue
    }
    fresh.push({ key: `${nextIdx}-${f.name}`, file: f, idx: nextIdx, status: 'waiting', progress: 0 })
    nextIdx += 1
  }
  reserved.set(opts.code, Math.max(reserved.get(opts.code) ?? 0, nextIdx - 1))

  const ignored = list.filter((f) => f.size > 0 && !isJpeg(f)).length
  const parts: string[] = []
  if (duplicates) parts.push(`${duplicates} photo${duplicates > 1 ? 's' : ''} déjà envoyée${duplicates > 1 ? 's' : ''}, ignorée${duplicates > 1 ? 's' : ''}.`)
  if (pending) parts.push(`${pending} photo${pending > 1 ? 's' : ''} déjà en cours d'envoi, ignorée${pending > 1 ? 's' : ''}.`)
  if (ignored) parts.push(`${ignored} fichier${ignored > 1 ? 's' : ''} non JPEG ignoré${ignored > 1 ? 's' : ''}.`)

  const started = fresh.length > 0 || revived.size > 0
  setLane(id, (l) => {
    const idle = !isActive(l)
    const before = l.items.length
    const kept = l.items
      // A new batch starts a new progress bar.
      .filter((i) => !(started && idle && i.status === 'done'))
      // A failed photo that is now on the server needs no retry.
      .filter((i) => !(i.status === 'error' && sent.has(fileKey(i.file))))
      .map((i) => {
        const file = revived.get(i.key)
        return file ? { ...i, file, status: 'waiting' as const, progress: 0, error: undefined, retry: undefined } : i
      })
    const reset = !idle && (revived.size > 0 || kept.length !== before)
    const next: Lane = {
      ...l,
      label: opts.label,
      notice: parts.join(' '),
      items: [...kept, ...fresh],
      runStart: started && idle ? null : l.runStart,
      runBytes: started && idle ? 0 : l.runBytes,
      finishedAt: started ? null : l.finishedAt,
      recent: started ? false : l.recent,
      dismissed: started ? false : l.dismissed,
    }
    return reset ? rebased(next) : next
  })
  notify()
  if (started) pump()
}

// The button "Renvoyer les photos en échec", or the connection coming back
// (auto): then only the photos that failed on the network go again, and a
// panel closed with its cross stays closed.
export function retryFailed(id: string, auto = false): void {
  if (stopped) return
  const lane = lanes.get(id)
  const again = (i: QueueItem) => i.status === 'error' && (!auto || i.retry === true)
  if (!lane?.items.some(again)) return
  const idle = !isActive(lane)
  setLane(id, (l) => {
    const next: Lane = {
      ...l,
      finishedAt: null,
      recent: false,
      dismissed: auto ? l.dismissed : false,
      runStart: idle ? null : l.runStart,
      runBytes: idle ? 0 : l.runBytes,
      items: l.items.map((i) => (again(i) ? { ...i, status: 'waiting' as const, progress: 0, error: undefined, retry: undefined } : i)),
    }
    return idle ? next : rebased(next)
  })
  notify()
  pump()
}

// The client's name can be typed after the photos were dropped.
export function renameLane(id: string, label: string): void {
  if (!lanes.has(id) || lanes.get(id)?.label === label) return
  setLane(id, (l) => ({ ...l, label }))
  notify()
}

// The cross of the progress panel: hidden until the next photos are added.
export function dismiss(ids: string[]): void {
  for (const id of ids) setLane(id, (l) => ({ ...l, dismissed: true }))
  notify()
}

// Photos deleted from the gallery leave the progress too, so dropping them
// again sends them again.
export function forgetPhotos(code: string, idxs: number[]): void {
  const gone = (i: QueueItem) => i.status === 'done' && idxs.includes(i.idx)
  const copy = new Map(lanes)
  let changed = false
  for (const l of lanes.values()) {
    if (l.code !== code || !l.items.some(gone)) continue
    copy.set(l.id, rebased({ ...l, items: l.items.filter((i) => !gone(i)) }))
    changed = true
  }
  if (!changed) return
  lanes = copy
  notify()
}

// A delivery erased or deleted, or the logout: its photos still waiting are
// not sent, and its progress is no longer shown. A photo already on its way
// stops before its next file, and its answer is ignored. Its number stays
// taken, so a later photo never writes over it. Without a code, every delivery
// is forgotten.
export function forgetDelivery(code?: string): void {
  const copy = new Map(lanes)
  for (const l of lanes.values()) if (code === undefined || l.code === code) copy.delete(l.id)
  if (copy.size === lanes.size) return
  lanes = copy
  notify()
  guard()
}

// ---------- sending ----------

// The lane with the fewest photos on their way goes first: a few retouched
// photos dropped during a big upload share the sending instead of waiting for
// its end.
function nextWaiting(): { lane: Lane; item: QueueItem } | null {
  let best: { lane: Lane; item: QueueItem; working: number } | null = null
  for (const lane of lanes.values()) {
    const item = lane.items.find((i) => i.status === 'waiting')
    if (!item) continue
    const working = lane.items.filter((i) => i.status === 'working').length
    if (!best || working < best.working) best = { lane, item, working }
  }
  return best
}

// Runs cb now if the page is in front, otherwise once Yassir comes back to it.
function whenSeen(cb: () => void): void {
  if (document.visibilityState === 'visible') return cb()
  const onShow = () => {
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange', onShow)
    cb()
  }
  document.addEventListener('visibilitychange', onShow)
}

function finishIfDone(id: string): void {
  const lane = lanes.get(id)
  if (!lane || isActive(lane) || lane.finishedAt !== null) return
  const stamp = Date.now()
  const failed = lane.items.some((i) => i.status === 'error')
  setLane(id, (l) => ({
    ...l,
    finishedAt: stamp,
    recent: true,
    runStart: null,
    // A photo that failed shows again in a panel closed during the upload.
    dismissed: l.dismissed && !failed,
  }))
  emit({ type: 'finished', lane: id, code: lane.code, order: lane.order })
  // "Sent" stays a few seconds on screen, counted from when Yassir can see it.
  whenSeen(() =>
    setTimeout(() => {
      const now = lanes.get(id)
      if (!now || now.finishedAt !== stamp || !now.recent) return
      setLane(id, (l) => ({ ...l, recent: false }))
      notify()
    }, SHOW_DONE_MS)
  )
}

function pump(): void {
  if (stopped) return
  const squeeze = compressOn()
  // With compression: one photo per compression worker, plus two being sent.
  const limit = squeeze ? poolSize() + 2 : CONCURRENCY
  while (running < limit) {
    const next = nextWaiting()
    if (!next) break
    const { lane, item } = next
    const gen = lane.gen
    // False once this lane was forgotten (delivery deleted or erased, logout).
    const live = () => lanes.get(lane.id)?.gen === gen
    const began = Date.now()
    running += 1
    setLane(lane.id, (l) => ({
      ...l,
      // The time left is measured from the first photo that goes out.
      runStart: l.runStart ?? began,
      runBytes: l.runStart === null ? progressOf(l).sent : l.runBytes,
      items: l.items.map((i) => (i.key === item.key ? { ...i, status: 'working' as const, progress: 0, error: undefined, retry: undefined } : i)),
    }))
    uploadPhoto(
      lane.code,
      item.idx,
      item.file,
      (p) => {
        if (!live()) return
        patchItem(lane.id, item.key, { progress: p })
        notifySoon()
      },
      lane.order,
      squeeze,
      () => live() && !stopped
    )
      .then((res) => {
        if (!live()) return
        patchItem(lane.id, item.key, { status: 'done', progress: 1, outSize: res.size })
        emit({ type: 'photo', lane: lane.id, code: lane.code, order: lane.order, photo: { idx: item.idx, name: item.file.name, ...res } })
      })
      .catch((err: unknown) => {
        if (!live() || stopped || err instanceof Cancelled) return
        if (err instanceof AuthError) {
          patchItem(lane.id, item.key, { status: 'error', error: 'Session expirée' })
          sessionLost()
          return
        }
        const network = err instanceof NetworkError
        // The connection came back while this photo was still trying: it goes again.
        if (network && lastOnline > began && navigator.onLine) {
          patchItem(lane.id, item.key, { status: 'waiting', progress: 0 })
          return
        }
        patchItem(lane.id, item.key, { status: 'error', error: err instanceof Error ? err.message : 'Erreur', retry: network })
      })
      .finally(() => {
        running -= 1
        pump()
        if (live()) finishIfDone(lane.id)
        notify()
        guard()
      })
  }
  notify()
  guard()
}

// The admin session ended (logout, or more than 7 days): nothing more can be
// sent. Back to the login page, which reloads this one and clears the queue;
// dropping the folder again afterwards resumes where it stopped.
function sessionLost(): void {
  if (stopped) return
  stopped = true
  const copy = new Map<string, Lane>()
  for (const [id, l] of lanes) {
    copy.set(id, {
      ...l,
      items: l.items.map((i) => (i.status === 'waiting' || i.status === 'working' ? { ...i, status: 'error' as const, error: 'Session expirée' } : i)),
    })
  }
  lanes = copy
  unguard()
  notify()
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
  const active = !stopped && anyActive(lanes)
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
// on the network meanwhile are sent again without a click.
function watchNetwork(): void {
  if (networkWatched) return
  networkWatched = true
  window.addEventListener('online', () => {
    lastOnline = Date.now()
    for (const l of lanes.values()) retryFailed(l.id, true)
  })
}
