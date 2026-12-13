'use client'

// Saves photos from the gallery page, in one tap on every device, like
// WeTransfer: several photos (or all of them) come as one ZIP file, which
// already works on iPhone, Android and computers. A single photo goes
// straight to the photo library on iPhone (share sheet) and is downloaded
// as it is elsewhere.
import { useCallback, useEffect, useRef, useState } from 'react'
import { MAX_PART_BYTES } from '@/lib/transfer/zip'
import { ZIP_PART_SIZE } from '@/lib/transfer/config'
import { fetchPhotoFile, haptic, photoUrl, track, triggerDownload, wait, zipSelectionUrl, zipUrl, type DeviceMode } from './client'
import type { ViewPhoto } from './TransferView'

const DONE_MS = 3000

// ready: iPhone only, the photo is loaded but the phone wants a fresh tap
// before opening the share sheet.
export type JobState = { phase: 'idle' } | { phase: 'busy' } | { phase: 'ready' } | { phase: 'done' } | { phase: 'error' }

// Same split as the server: one ZIP, unless it would pass 3.5 GB.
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
  zipCount: number // number of ZIP files of the whole gallery (1 in practice)
  onComplete: () => void
}

export function useSaveJob({ code, mode, zipCount, onComplete }: Options) {
  const [state, setState] = useState<JobState>({ phase: 'idle' })
  const readyFile = useRef<File | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    []
  )

  const finish = useCallback(() => {
    readyFile.current = null
    setState({ phase: 'done' })
    haptic()
    onComplete()
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setState({ phase: 'idle' }), DONE_MS)
  }, [onComplete])

  const share = useCallback(
    async (file: File) => {
      try {
        await navigator.share({ files: [file] })
        track(code, 'save', 'gallery:1')
        finish()
      } catch {
        // Cancelled, or the phone wants a fresh tap: the photo stays ready.
        readyFile.current = file
        setState({ phase: 'ready' })
      }
    },
    [code, finish]
  )

  const start = useCallback(
    async (photos: ViewPhoto[], all: boolean) => {
      if (photos.length === 0 || state.phase === 'busy') return
      if (timer.current) clearTimeout(timer.current)

      // One photo on iPhone: straight to the Photos app.
      if (photos.length === 1 && mode === 'share') {
        if (state.phase === 'ready' && readyFile.current) return share(readyFile.current)
        setState({ phase: 'busy' })
        try {
          await share(await fetchPhotoFile(code, photos[0].idx, photos[0].name))
        } catch {
          setState({ phase: 'error' })
        }
        return
      }

      // One photo elsewhere: downloaded as it is.
      if (photos.length === 1) {
        triggerDownload(photoUrl(code, photos[0].idx, 'orig', true))
        return finish()
      }

      // Several photos: one ZIP file, started right away by the tap.
      const urls = all
        ? Array.from({ length: zipCount }, (_, i) => zipUrl(code, i + 1))
        : zipChunks(photos).map((part) => zipSelectionUrl(code, part.map((p) => p.idx)))
      for (let i = 0; i < urls.length; i++) {
        triggerDownload(urls[i])
        if (i < urls.length - 1) await wait(1200)
      }
      finish()
    },
    [code, mode, zipCount, state.phase, share, finish]
  )

  const reset = useCallback(() => {
    readyFile.current = null
    if (timer.current) clearTimeout(timer.current)
    setState({ phase: 'idle' })
  }, [])

  return { state, start, reset }
}
