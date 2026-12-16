// Pool of compression workers for the admin upload. A 40 Mpx photo needs about
// 1.4 GB of memory while it is compressed, so the pool stays small: 3 workers
// when the browser reports 8 GB or more, 2 otherwise. Any failure (old
// browser, codec not loaded, out of memory, more than 2 minutes) gives null and
// the original file is sent instead.

import type { CompressResult } from '@/lib/transfer/compress/search'
import type { CompressJob, CompressMessage } from './compress.worker'

interface Slot {
  worker: Worker | null
  busy: boolean
}

interface Pending {
  resolve: (r: CompressResult | null) => void
  onProgress: (fraction: number) => void
  slot: Slot
  timer: number
}

const TIMEOUT_MS = 120_000
let slots: Slot[] = []
const waiting: ((slot: Slot) => void)[] = []
const pending = new Map<number, Pending>()
let nextId = 1

export function compressionSupported(): boolean {
  return typeof window !== 'undefined' && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined'
}

export function poolSize(): number {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const cores = navigator.hardwareConcurrency || 4
  const byMemory = memory === undefined ? 2 : memory >= 8 ? 3 : memory >= 4 ? 2 : 1
  return Math.max(1, Math.min(byMemory, cores - 1))
}

function finish(id: number, result: CompressResult | null, broken = false): void {
  const job = pending.get(id)
  if (!job) return
  pending.delete(id)
  window.clearTimeout(job.timer)
  if (broken && job.slot.worker) {
    job.slot.worker.terminate()
    job.slot.worker = null
  }
  release(job.slot)
  job.resolve(result)
}

function workerOf(slot: Slot): Worker {
  if (slot.worker) return slot.worker
  const worker = new Worker(new URL('./compress.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e: MessageEvent<CompressMessage>) => {
    const msg = e.data
    if ('progress' in msg) pending.get(msg.id)?.onProgress(msg.progress)
    else if ('result' in msg) finish(msg.id, msg.result)
    else finish(msg.id, null)
  }
  worker.onerror = () => {
    for (const [id, job] of pending) if (job.slot === slot) finish(id, null, true)
  }
  slot.worker = worker
  return worker
}

function release(slot: Slot): void {
  const next = waiting.shift()
  if (next) next(slot)
  else slot.busy = false
}

function acquire(): Promise<Slot> {
  if (slots.length === 0) slots = Array.from({ length: poolSize() }, () => ({ worker: null, busy: false }))
  const free = slots.find((s) => !s.busy)
  if (free) {
    free.busy = true
    return Promise.resolve(free)
  }
  return new Promise((resolve) => waiting.push(resolve))
}

// Compressed version of the file, or null to send the original.
export async function compressPhoto(file: File, onProgress: (fraction: number) => void): Promise<CompressResult | null> {
  if (!compressionSupported()) return null
  const slot = await acquire()
  let buffer: ArrayBuffer
  try {
    buffer = await file.arrayBuffer()
  } catch {
    release(slot)
    return null
  }
  return new Promise((resolve) => {
    const id = nextId++
    const timer = window.setTimeout(() => finish(id, null, true), TIMEOUT_MS)
    pending.set(id, { resolve, onProgress, slot, timer })
    try {
      const job: CompressJob = { id, buffer }
      workerOf(slot).postMessage(job, [buffer])
    } catch {
      finish(id, null, true)
    }
  })
}
