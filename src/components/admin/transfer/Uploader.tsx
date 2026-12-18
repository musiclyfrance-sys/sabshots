'use client'

// Drag-and-drop upload of a session's photos (files or a whole folder). The
// compression and the sending run in uploadQueue.ts, outside this component,
// so they go on when Yassir opens another admin page or another application;
// coming back shows where they stand. A photo already sent (same name and
// original size) is skipped, so dropping the folder again resumes an
// interrupted upload.
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'
import { formatBytes } from '@/lib/transfer/config'
import { compressionSupported } from './compress'
import { Bar, TimeLeft } from './UploadIndicator'
import {
  addFiles,
  anyActive,
  compressOn,
  getLanes,
  getServerLanes,
  laneId,
  listen,
  onCompressChange,
  progressOf,
  renameLane,
  retryFailed,
  setCompressOn,
  subscribe,
  type QueueEvent,
  type UploadedPhoto,
} from './uploadQueue'
import { btnLight, muted } from './ui'

export type { UploadedPhoto }

const noSubscribe = () => () => {}

interface Props {
  code: string
  existing: { idx: number; name: string; size: number; src_size?: number | null }[] // photos of this uploader (skips repeats)
  maxIdx?: number // highest photo number of the whole delivery
  order?: string // uploads the retouched photos of this paid order
  label?: string // client's name, shown in the progress panel of the other admin pages
  title?: string
  hint?: string
  compact?: boolean
  disabled?: boolean
  onPhoto: (photo: UploadedPhoto) => void
  onFinished: () => void
}

async function filesFromDrop(dt: DataTransfer): Promise<File[]> {
  // Entries must be read during the drop event, before any await.
  const entries = Array.from(dt.items)
    .map((item) => item.webkitGetAsEntry?.() ?? null)
    .filter((e): e is FileSystemEntry => e !== null)
  if (entries.length === 0) return Array.from(dt.files)
  const out: File[] = []
  const walk = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      out.push(await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej)))
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader()
      for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej))
        if (batch.length === 0) break
        for (const e of batch) await walk(e)
      }
    }
  }
  for (const e of entries) await walk(e)
  return out
}

export default function Uploader({ code, existing, maxIdx = 0, order, label = '', title, hint, compact, disabled, onPhoto, onFinished }: Props) {
  const id = laneId(code, order ?? null)
  const [over, setOver] = useState(false)
  const lanes = useSyncExternalStore(subscribe, getLanes, getServerLanes)
  const compress = useSyncExternalStore(onCompressChange, compressOn, () => false)
  const canCompress = useSyncExternalStore(noSubscribe, compressionSupported, () => false)
  const inputRef = useRef<HTMLInputElement>(null)
  const labelRef = useRef(label) // a name typed while a dropped folder is being read

  // Photos sent while this page is open appear in it right away.
  const onEvent = useEffectEvent((e: QueueEvent) => {
    if (e.lane !== id) return
    if (e.type === 'photo') onPhoto(e.photo)
    else onFinished()
  })
  // Photos that arrived while the page was still loading are fetched once.
  const onMount = useEffectEvent(() => {
    const lane = getLanes().get(id)
    if (lane?.items.some((i) => i.status === 'done' && !existing.some((p) => p.idx === i.idx))) onFinished()
  })
  useEffect(() => {
    onMount()
    return listen((e) => onEvent(e))
  }, [])
  // The client's name typed after the drop reaches the panel of the other pages.
  useEffect(() => {
    labelRef.current = label
    renameLane(id, label)
  }, [id, label])

  const add = (files: File[]) => addFiles({ code, order: order ?? null, label: labelRef.current, existing, maxIdx }, files)

  const lane = lanes.get(id)
  const items = lane?.items ?? []
  const busy = anyActive(lanes)
  const active = items.some((i) => i.status === 'waiting' || i.status === 'working')
  const queued = active && lane?.runStart === null // waiting for another delivery's photos
  const waitingCount = items.filter((i) => i.status === 'waiting').length
  const doneCount = items.filter((i) => i.status === 'done').length
  const errors = items.filter((i) => i.status === 'error')
  const fraction = lane ? progressOf(lane).fraction : 0
  const sent = items.filter((i) => i.status === 'done' && i.outSize !== undefined)
  const srcDone = sent.reduce((s, i) => s + i.file.size, 0)
  const outDone = sent.reduce((s, i) => s + (i.outSize ?? 0), 0)
  const saved = srcDone ? Math.round((1 - outDone / srcDone) * 100) : 0

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (disabled) return
          void filesFromDrop(e.dataTransfer).then(add)
        }}
        className={`flex ${compact ? 'min-h-[96px] py-5' : 'min-h-[150px] py-8'} w-full flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed px-4 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          over ? 'border-[rgb(37,211,102)] bg-[rgba(37,211,102,0.06)]' : 'border-[rgb(214,218,225)] bg-[rgb(250,250,252)] hover:border-[rgb(160,166,176)]'
        }`}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V3.75m0 0L7.5 8.25M12 3.75l4.5 4.5M4.5 15.75v2.25A2.25 2.25 0 006.75 20.25h10.5a2.25 2.25 0 002.25-2.25v-2.25" />
        </svg>
        <span className="text-[15px] font-semibold text-[rgb(17,17,19)]">{title ?? 'Glissez ici les photos ou le dossier de la séance'}</span>
        <span className="text-[13px] text-[rgb(107,114,128)]">{hint ?? 'Photos JPEG en pleine qualité, ou cliquez pour les choisir.'}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,.jpg,.jpeg"
        multiple
        hidden
        onChange={(e) => {
          add(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      {canCompress && (
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 self-start text-[14px] text-[rgb(17,17,19)]">
          <input
            type="checkbox"
            checked={compress}
            disabled={busy}
            onChange={(e) => setCompressOn(e.target.checked)}
            className="h-[18px] w-[18px] accent-[rgb(17,17,19)]"
          />
          Compresser les photos avant l&apos;envoi (recommandé)
        </label>
      )}
      {lane?.notice && <p className={muted}>{lane.notice}</p>}

      {items.length > 0 && (
        <div className="flex flex-col gap-2 rounded-[14px] bg-[rgb(247,248,250)] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
            <span className="font-semibold text-[rgb(17,17,19)]">
              {queued
                ? `En attente : ${waitingCount} photo${waitingCount > 1 ? 's' : ''}, l'envoi commence dès qu'une place se libère`
                : active
                ? `Envoi en cours : ${doneCount} sur ${items.length} photo${items.length > 1 ? 's' : ''}`
                : errors.length
                  ? `${doneCount} photo${doneCount > 1 ? 's' : ''} envoyée${doneCount > 1 ? 's' : ''}, ${errors.length} en échec`
                  : `${doneCount} photo${doneCount > 1 ? 's' : ''} envoyée${doneCount > 1 ? 's' : ''}`}
            </span>
            <span className="tabular-nums text-[rgb(107,114,128)]">
              {Math.round(fraction * 100)} %
              {active && lane && <TimeLeft lane={lane}>{(min) => `, environ ${min} min`}</TimeLeft>}
            </span>
          </div>
          <Bar fraction={fraction} className="h-2" />
          {saved > 0 && (
            <p className={`${muted} tabular-nums`}>
              Compression : {formatBytes(srcDone)} réduits à {formatBytes(outDone)}, soit {saved} % de moins.
            </p>
          )}
          {active && (
            <p className={muted}>L&apos;envoi continue si vous changez de page ou d&apos;application.</p>
          )}
          {errors.length > 0 && !active && (
            <div className="flex flex-col gap-2">
              <ul className="m-0 list-none p-0 text-[13px] text-[rgb(185,28,28)]">
                {errors.slice(0, 5).map((i) => (
                  <li key={i.key}>
                    {i.file.name} : {i.error}
                  </li>
                ))}
                {errors.length > 5 && <li>et {errors.length - 5} autres.</li>}
              </ul>
              <button type="button" onClick={() => retryFailed(id)} className={`${btnLight} self-start`}>
                Renvoyer les photos en échec
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
