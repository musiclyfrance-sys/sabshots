'use client'

// Drag-and-drop upload of a session's photos (files or a whole folder).
// Each photo is compressed in the browser (unless the box is unticked), then
// sent; a photo already sent (same name and original size) is skipped, so
// dropping the folder again resumes an interrupted upload.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { formatBytes } from '@/lib/transfer/config'
import { compressionSupported, poolSize } from './compress'
import { AuthError, isJpeg, uploadPhoto } from './upload'
import { btnLight, muted } from './ui'

const CONCURRENCY = 3 // without compression
const COMPRESS_KEY = 'sabshots-transfer-compress'
const COMPRESS_EVENT = 'sabshots-transfer-compress'

// "Compress before sending" box, remembered in this browser (ticked by default).
const compressOn = () => compressionSupported() && window.localStorage.getItem(COMPRESS_KEY) !== 'off'
const onCompressChange = (cb: () => void) => {
  window.addEventListener(COMPRESS_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(COMPRESS_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}
const setCompressOn = (on: boolean) => {
  window.localStorage.setItem(COMPRESS_KEY, on ? 'on' : 'off')
  window.dispatchEvent(new Event(COMPRESS_EVENT))
}
const noSubscribe = () => () => {}

// Numbers already given out on this page, per delivery: the uploader of the
// session photos and those of the retouched photos never pick the same one.
const reserved = new Map<string, number>()

export interface UploadedPhoto {
  idx: number
  name: string
  size: number
  srcSize: number
  width: number
  height: number
}

interface Item {
  key: string
  file: File
  idx: number
  status: 'waiting' | 'working' | 'done' | 'error'
  progress: number
  outSize?: number // bytes stored once sent
  error?: string
}

interface Props {
  code: string
  existing: { idx: number; name: string; size: number; src_size?: number | null }[] // photos of this uploader (skips repeats)
  maxIdx?: number // highest photo number of the whole delivery
  order?: string // uploads the retouched photos of this paid order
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

export default function Uploader({ code, existing, maxIdx = 0, order, title, hint, compact, disabled, onPhoto, onFinished }: Props) {
  const [items, setItems] = useState<Item[]>([])
  const [over, setOver] = useState(false)
  const [notice, setNotice] = useState('')
  const [startedAt, setStartedAt] = useState(0)
  const [now, setNow] = useState(0)
  const compress = useSyncExternalStore(onCompressChange, compressOn, () => false)
  const canCompress = useSyncExternalStore(noSubscribe, compressionSupported, () => false)
  const itemsRef = useRef<Item[]>([])
  const running = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const sync = () => setItems([...itemsRef.current])
  const update = (key: string, patch: Partial<Item>) => {
    itemsRef.current = itemsRef.current.map((i) => (i.key === key ? { ...i, ...patch } : i))
    sync()
  }

  const pump = () => {
    // With compression: one photo per worker plus two being sent.
    const squeeze = compressOn()
    const limit = squeeze ? poolSize() + 2 : CONCURRENCY
    while (running.current < limit) {
      const next = itemsRef.current.find((i) => i.status === 'waiting')
      if (!next) break
      running.current += 1
      update(next.key, { status: 'working', progress: 0, error: undefined })
      uploadPhoto(code, next.idx, next.file, (p) => update(next.key, { progress: p }), order ?? null, squeeze)
        .then((res) => {
          update(next.key, { status: 'done', progress: 1, outSize: res.size })
          onPhoto({ idx: next.idx, name: next.file.name, ...res })
        })
        .catch((err: unknown) => {
          if (err instanceof AuthError) window.location.replace(`${window.location.origin}/admin/login`)
          update(next.key, { status: 'error', error: err instanceof Error ? err.message : 'Erreur' })
        })
        .finally(() => {
          running.current -= 1
          pump()
          if (running.current === 0 && !itemsRef.current.some((i) => i.status === 'waiting')) onFinished()
        })
    }
  }

  const addFiles = (list: File[]) => {
    const jpegs = list
      .filter((f) => f.size > 0 && isJpeg(f))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    const known = new Set([
      ...existing.map((p) => `${p.name}:${p.src_size ?? p.size}`),
      ...itemsRef.current.filter((i) => i.status !== 'error').map((i) => `${i.file.name}:${i.file.size}`),
    ])
    let nextIdx = Math.max(maxIdx, reserved.get(code) ?? 0, ...existing.map((p) => p.idx), ...itemsRef.current.map((i) => i.idx)) + 1
    const fresh: Item[] = []
    let duplicates = 0
    for (const f of jpegs) {
      const k = `${f.name}:${f.size}`
      if (known.has(k)) {
        duplicates += 1
        continue
      }
      known.add(k)
      fresh.push({ key: `${nextIdx}-${f.name}`, file: f, idx: nextIdx, status: 'waiting', progress: 0 })
      nextIdx += 1
    }
    reserved.set(code, nextIdx - 1)
    const ignored = list.filter((f) => f.size > 0 && !isJpeg(f)).length
    const parts: string[] = []
    if (duplicates) parts.push(`${duplicates} photo${duplicates > 1 ? 's' : ''} déjà envoyée${duplicates > 1 ? 's' : ''}, ignorée${duplicates > 1 ? 's' : ''}.`)
    if (ignored) parts.push(`${ignored} fichier${ignored > 1 ? 's' : ''} non JPEG ignoré${ignored > 1 ? 's' : ''}.`)
    setNotice(parts.join(' '))
    if (fresh.length === 0) return
    if (!itemsRef.current.some((i) => i.status === 'waiting' || i.status === 'working')) {
      itemsRef.current = itemsRef.current.filter((i) => i.status !== 'done')
      setStartedAt(Date.now())
    }
    itemsRef.current = [...itemsRef.current, ...fresh]
    sync()
    pump()
  }

  const retryFailed = () => {
    itemsRef.current = itemsRef.current.map((i) => (i.status === 'error' ? { ...i, status: 'waiting', progress: 0 } : i))
    sync()
    pump()
  }

  const active = items.some((i) => i.status === 'waiting' || i.status === 'working')

  // While sending: keep the screen awake, warn before closing the page, refresh the ETA.
  useEffect(() => {
    if (!active) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    let lock: WakeLockSentinel | null = null
    navigator.wakeLock
      ?.request('screen')
      .then((l) => {
        lock = l
      })
      .catch(() => {})
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.clearInterval(timer)
      void lock?.release().catch(() => {})
    }
  }, [active])

  const totalBytes = items.reduce((s, i) => s + i.file.size, 0)
  const sentBytes = items.reduce((s, i) => s + i.file.size * i.progress, 0)
  const doneCount = items.filter((i) => i.status === 'done').length
  const errors = items.filter((i) => i.status === 'error')
  const fraction = totalBytes ? sentBytes / totalBytes : 0
  const sent = items.filter((i) => i.status === 'done' && i.outSize !== undefined)
  const srcDone = sent.reduce((s, i) => s + i.file.size, 0)
  const outDone = sent.reduce((s, i) => s + (i.outSize ?? 0), 0)
  const saved = srcDone ? Math.round((1 - outDone / srcDone) * 100) : 0
  const elapsed = (now - startedAt) / 1000
  const eta = active && fraction > 0.02 && elapsed > 5 ? Math.round((elapsed / fraction - elapsed) / 60) : null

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
          void filesFromDrop(e.dataTransfer).then(addFiles)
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
          addFiles(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      {canCompress && (
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 self-start text-[14px] text-[rgb(17,17,19)]">
          <input
            type="checkbox"
            checked={compress}
            disabled={active}
            onChange={(e) => setCompressOn(e.target.checked)}
            className="h-[18px] w-[18px] accent-[rgb(17,17,19)]"
          />
          Compresser les photos avant l&apos;envoi (recommandé)
        </label>
      )}
      {notice && <p className={muted}>{notice}</p>}

      {items.length > 0 && (
        <div className="flex flex-col gap-2 rounded-[14px] bg-[rgb(247,248,250)] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
            <span className="font-semibold text-[rgb(17,17,19)]">
              {active
                ? `Envoi en cours : ${doneCount} sur ${items.length} photos`
                : errors.length
                  ? `${doneCount} photos envoyées, ${errors.length} en échec`
                  : `${doneCount} photo${doneCount > 1 ? 's' : ''} envoyée${doneCount > 1 ? 's' : ''}`}
            </span>
            <span className="tabular-nums text-[rgb(107,114,128)]">
              {Math.round(fraction * 100)} %{eta !== null && `, environ ${Math.max(1, eta)} min`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[rgb(226,229,235)]">
            <div className="h-full rounded-full bg-[rgb(37,211,102)] transition-[width] duration-300" style={{ width: `${fraction * 100}%` }} />
          </div>
          {saved > 0 && (
            <p className={`${muted} tabular-nums`}>
              Compression : {formatBytes(srcDone)} réduits à {formatBytes(outDone)}, soit {saved} % de moins.
            </p>
          )}
          {active && <p className={muted}>Gardez cette page ouverte pendant l&apos;envoi. Vous pouvez remplir la lettre en attendant.</p>}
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
              <button type="button" onClick={retryFailed} className={`${btnLight} self-start`}>
                Renvoyer les photos en échec
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
