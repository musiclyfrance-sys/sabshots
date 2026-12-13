'use client'

// Saves a list of photos (the selection, or every photo) from the gallery page.
// iPhone: groups of 10 sent to the share sheet, the next group prepared while
// the client saves the current one. Android: downloads one by one.
// Computer: one ZIP file (or several for more than 100 photos).
import { useCallback, useEffect, useRef, useState } from 'react'
import { MAX_PART_BYTES } from '@/lib/transfer/zip'
import { ZIP_PART_SIZE } from '@/lib/transfer/config'
import {
  fetchPhotoFile,
  haptic,
  mapLimit,
  photoUrl,
  track,
  triggerDownload,
  wait,
  zipSelectionUrl,
  zipUrl,
  type DeviceMode,
} from './client'
import type { ViewPhoto } from './TransferView'

export const SHARE_BATCH = 10
const DONE_MS = 3000

export type JobState =
  | { phase: 'idle' }
  | { phase: 'busy'; done: number; total: number }
  | { phase: 'ready'; step: number; steps: number }
  | { phase: 'done' }
  | { phase: 'error' }

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

// Same split as the server (100 photos and 3.5 GB at most per ZIP).
function zipChunks(list: ViewPhoto[]): ViewPhoto[][] {
  const out: ViewPhoto[][] = []
  let cur: ViewPhoto[] = []
  let bytes = 0
  for (const p of list) {
    if (cur.length > 0 && (cur.length >= ZIP_PART_SIZE || bytes + p.size > MAX_PART_BYTES)) {
      out.push(cur)
      cur = []
      bytes = 0
    }
    cur.push(p)
    bytes += p.size
  }
  if (cur.length > 0) out.push(cur)
  return out
}

interface Options {
  code: string
  mode: DeviceMode
  zipCount: number // number of ZIP files of the whole gallery
  onComplete: () => void
}

export function useSaveJob({ code, mode, zipCount, onComplete }: Options) {
  const [state, setState] = useState<JobState>({ phase: 'idle' })
  const job = useRef<{ batches: ViewPhoto[][]; step: number; files: File[] | null } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    []
  )

  const finish = useCallback(() => {
    job.current = null
    setState({ phase: 'done' })
    haptic()
    onComplete()
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setState({ phase: 'idle' }), DONE_MS)
  }, [onComplete])

  const prepare = useCallback(async () => {
    const j = job.current
    if (!j) return
    const list = j.batches[j.step]
    let done = 0
    setState({ phase: 'busy', done, total: list.length })
    try {
      const files = await mapLimit(list, 3, async (p) => {
        const file = await fetchPhotoFile(code, p.idx, p.name)
        done += 1
        if (job.current === j) setState({ phase: 'busy', done, total: list.length })
        return file
      })
      if (job.current !== j) return
      j.files = files
      setState({ phase: 'ready', step: j.step + 1, steps: j.batches.length })
    } catch {
      if (job.current !== j) return
      job.current = null
      setState({ phase: 'error' })
    }
  }, [code])

  const share = useCallback(async () => {
    const j = job.current
    if (!j?.files) return
    try {
      await navigator.share({ files: j.files })
      track(code, 'save', `gallery:${j.files.length}`)
      j.files = null
      j.step += 1
      if (j.step >= j.batches.length) finish()
      else void prepare()
    } catch {
      // Cancelled or refused: the photos stay ready for another tap.
      if (job.current === j) setState({ phase: 'ready', step: j.step + 1, steps: j.batches.length })
    }
  }, [code, finish, prepare])

  const start = useCallback(
    async (photos: ViewPhoto[], all: boolean) => {
      if (photos.length === 0 || state.phase === 'busy') return
      if (timer.current) clearTimeout(timer.current)

      if (mode === 'share') {
        if (state.phase === 'ready' && job.current?.files) return share()
        job.current = { batches: chunk(photos, SHARE_BATCH), step: 0, files: null }
        return prepare()
      }

      if (mode === 'download') {
        setState({ phase: 'busy', done: 0, total: photos.length })
        for (let i = 0; i < photos.length; i++) {
          triggerDownload(photoUrl(code, photos[i].idx, 'orig', true))
          setState({ phase: 'busy', done: i + 1, total: photos.length })
          await wait(450)
        }
        track(code, 'save', `gallery:${photos.length}`)
        return finish()
      }

      // Computer: one photo is downloaded as it is, several come in a ZIP.
      if (photos.length === 1) {
        triggerDownload(photoUrl(code, photos[0].idx, 'orig', true))
      } else {
        const urls = all
          ? Array.from({ length: zipCount }, (_, i) => zipUrl(code, i + 1))
          : zipChunks(photos).map((part) => zipSelectionUrl(code, part.map((p) => p.idx)))
        setState({ phase: 'busy', done: 0, total: urls.length })
        for (let i = 0; i < urls.length; i++) {
          triggerDownload(urls[i])
          if (i < urls.length - 1) await wait(1200)
        }
      }
      finish()
    },
    [code, mode, zipCount, state.phase, share, prepare, finish]
  )

  const reset = useCallback(() => {
    job.current = null
    if (timer.current) clearTimeout(timer.current)
    setState({ phase: 'idle' })
  }, [])

  return { state, start, reset }
}
