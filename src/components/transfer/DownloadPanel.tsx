'use client'

// "Download all photos" block, the main action of the client page.
// iPhone: groups of 10 photos sent to the share sheet ("Save Images").
// Android: groups of 10 photos downloaded one by one into the gallery.
// Computer: ZIP files of up to 100 photos.
// Each button turns green with a small pop when it is done, stays green for
// a few seconds, then goes back to "Download"; the row keeps a check.
import { useEffect, useRef, useState } from 'react'
import { WhatsAppGlyph } from '@/components/icons'
import type { Dict } from '@/lib/transfer/i18n'
import ActionButton, { type ActionState } from './ActionButton'
import {
  fetchPhotoFile,
  haptic,
  mapLimit,
  photoUrl,
  sizeLabel,
  track,
  triggerDownload,
  wait,
  zipUrl,
  type DeviceMode,
} from './client'
import { CheckIcon, DownloadIcon } from './icons'
import type { ViewPhoto } from './TransferView'

export const BATCH_SIZE = 10
const DONE_MS = 3000

interface Props {
  code: string
  photos: ViewPhoto[]
  zip: { count: number; bytes: number }[]
  dict: Dict
  lang: string
  mode: DeviceMode
  defaultMode: DeviceMode
  onMode: (mode: DeviceMode) => void
  whatsapp: string
  onAllDone: () => void
}

type Row = { status: 'idle' | 'loading' | 'ready' | 'done' | 'error'; done: number }

const rowClass =
  'flex items-center justify-between gap-3 rounded-[18px] border border-[rgb(236,238,242)] bg-white py-2.5 pl-3.5 pr-2.5 tabular-nums sm:pl-5'

export default function DownloadPanel({ code, photos, zip, dict, lang, mode, defaultMode, onMode, whatsapp, onAllDone }: Props) {
  const batches: ViewPhoto[][] = []
  for (let i = 0; i < photos.length; i += BATCH_SIZE) batches.push(photos.slice(i, i + BATCH_SIZE))
  const totalBytes = photos.reduce((sum, p) => sum + p.size, 0)

  const [rows, setRows] = useState<Record<string, Row>>({})
  const [saved, setSaved] = useState<Set<string>>(() => new Set())
  const savedRef = useRef(new Set<string>())
  const allDoneSent = useRef(false)
  // Only one group of full-quality files is kept in memory at a time.
  const ready = useRef<{ key: string; files: File[] } | null>(null)
  const busy = useRef(false)
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  useEffect(() => {
    const list = timers.current
    return () => list.forEach(clearTimeout)
  }, [])

  const setRow = (key: string, row: Row) => setRows((prev) => ({ ...prev, [key]: row }))

  // Green for a few seconds, then back to "Download". Counts toward "all done".
  const markDone = (key: string, total: number) => {
    setRow(key, { status: 'done', done: 0 })
    haptic()
    savedRef.current.add(key)
    setSaved(new Set(savedRef.current))
    const sameKind = [...savedRef.current].filter((k) => k[0] === key[0]).length
    if (sameKind >= total && !allDoneSent.current) {
      allDoneSent.current = true
      setTimeout(onAllDone, 1200)
    }
    const old = timers.current.get(key)
    if (old) clearTimeout(old)
    timers.current.set(
      key,
      setTimeout(() => setRows((prev) => (prev[key]?.status === 'done' ? { ...prev, [key]: { status: 'idle', done: 0 } } : prev)), DONE_MS)
    )
  }

  const range = (b: number) => ({ from: b * BATCH_SIZE + 1, to: b * BATCH_SIZE + batches[b].length })

  // ---------- iPhone ----------
  const prepare = async (b: number) => {
    if (busy.current) return
    busy.current = true
    const key = `b${b}`
    if (ready.current && ready.current.key !== key) {
      setRow(ready.current.key, { status: 'idle', done: 0 })
      ready.current = null
    }
    setRow(key, { status: 'loading', done: 0 })
    try {
      let done = 0
      const files = await mapLimit(batches[b], 3, async (p) => {
        const file = await fetchPhotoFile(code, p.idx, p.name)
        done += 1
        setRow(key, { status: 'loading', done })
        return file
      })
      ready.current = { key, files }
      setRow(key, { status: 'ready', done: files.length })
    } catch {
      setRow(key, { status: 'error', done: 0 })
    } finally {
      busy.current = false
    }
  }

  const shareBatch = async (b: number) => {
    const key = `b${b}`
    const held = ready.current
    if (!held || held.key !== key) return prepare(b)
    try {
      await navigator.share({ files: held.files })
      ready.current = null
      const { from, to } = range(b)
      track(code, 'save', `${from}-${to}`)
      markDone(key, batches.length)
      // Gets the next photos ready so the next tap opens the sheet at once.
      for (let n = b + 1; n < batches.length; n++) {
        if (!savedRef.current.has(`b${n}`)) {
          void prepare(n)
          break
        }
      }
    } catch {
      // Cancelled or refused: the files stay ready for another tap.
      setRow(key, { status: 'ready', done: held.files.length })
    }
  }

  // ---------- Android ----------
  const downloadBatch = async (b: number) => {
    const key = `b${b}`
    const list = batches[b]
    setRow(key, { status: 'loading', done: 0 })
    for (let i = 0; i < list.length; i++) {
      triggerDownload(photoUrl(code, list[i].idx, 'orig', true))
      setRow(key, { status: 'loading', done: i + 1 })
      await wait(450)
    }
    const { from, to } = range(b)
    track(code, 'save', `${from}-${to}`)
    markDone(key, batches.length)
  }

  const onRow = (b: number, status: Row['status']) => {
    if (status === 'loading') return
    if (mode === 'share') void (status === 'ready' ? shareBatch(b) : prepare(b))
    else void downloadBatch(b)
  }

  const batchesSaved = batches.filter((_, b) => saved.has(`b${b}`)).length
  const progress = batchesSaved / Math.max(1, batches.length)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <h2 className="m-0 text-[24px] font-medium leading-[1.25] text-[rgb(1,1,1)] sm:text-[28px]">
          {mode === 'share' ? dict.saveToPhotos : dict.downloadAll}
        </h2>
        <p className="m-0 text-[15px] leading-[1.5] text-[rgb(110,110,110)]">
          {mode === 'download' ? dict.downloadSubPhone(photos.length) : dict.downloadSub(photos.length, sizeLabel(lang, totalBytes))}
        </p>
        {mode === 'share' && (
          <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[14px] text-[rgb(110,110,110)]">
            {dict.iosHint}
            <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-[rgb(225,227,232)] bg-white px-2.5 py-1 text-[13px] text-[rgb(1,1,1)]">
              <DownloadIcon size={14} />
              {dict.iosAction}
            </span>
          </p>
        )}
      </div>

      {mode !== 'zip' && batches.length > 1 && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgb(232,234,240)]" aria-hidden="true">
          <div
            className="h-full w-full origin-left rounded-full bg-[rgb(37,211,102)] transition-transform duration-500"
            style={{ transform: `scaleX(${progress})`, transitionTimingFunction: 'var(--tx-ease-out)' }}
          />
        </div>
      )}

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {mode === 'zip'
          ? zip.map((part, i) => {
              const key = `z${i}`
              const state: ActionState = rows[key]?.status === 'done' ? 'done' : 'idle'
              return (
                <li key={key} className={rowClass}>
                  <RowLabel done={saved.has(key)} title={dict.zipPart(i + 1, zip.length)} detail={zip.length > 1 ? dict.zipDetail(part.count, sizeLabel(lang, part.bytes)) : undefined} />
                  <ActionButton
                    state={state}
                    label={state === 'done' ? dict.saved : dict.download}
                    href={zipUrl(code, i + 1)}
                    onClick={() => markDone(key, zip.length)}
                  />
                </li>
              )
            })
          : batches.map((list, b) => {
              const key = `b${b}`
              const row = rows[key] ?? { status: 'idle', done: 0 }
              const { from, to } = range(b)
              const state: ActionState =
                row.status === 'loading' ? 'busy' : row.status === 'ready' ? 'ready' : row.status === 'done' ? 'done' : 'idle'
              const label =
                row.status === 'loading'
                  ? `${row.done}/${list.length}`
                  : row.status === 'ready'
                    ? dict.saveNow
                    : row.status === 'done'
                      ? dict.saved
                      : row.status === 'error'
                        ? dict.retry
                        : dict.download
              return (
                <li key={key} className={rowClass}>
                  <RowLabel done={saved.has(key)} title={dict.saveBatch(from, to)} />
                  <ActionButton state={state} label={label} onClick={() => onRow(b, row.status)} />
                </li>
              )
            })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <a
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-2 text-[14px] text-[rgb(110,110,110)] no-underline hover:text-[rgb(1,1,1)]"
        >
          <WhatsAppGlyph size={15} />
          {dict.helpLink}
        </a>
        {defaultMode !== 'zip' && (
          <button
            type="button"
            onClick={() => onMode(mode === 'zip' ? defaultMode : 'zip')}
            className="min-h-[44px] text-[14px] text-[rgb(110,110,110)] underline underline-offset-4 hover:text-[rgb(1,1,1)]"
          >
            {mode === 'zip' ? dict.photosInstead : dict.zipInstead}
          </button>
        )}
      </div>
    </div>
  )
}

function RowLabel({ done, title, detail }: { done: boolean; title: string; detail?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
          done ? 'bg-[rgb(37,211,102)] text-white' : 'border border-[rgb(215,218,225)] text-transparent'
        }`}
        aria-hidden="true"
      >
        <CheckIcon size={12} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[15px] text-[rgb(1,1,1)]">{title}</span>
        {detail && <span className="text-[13px] text-[rgb(124,124,124)]">{detail}</span>}
      </span>
    </span>
  )
}
