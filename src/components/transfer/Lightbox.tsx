'use client'

// Full-screen viewer: swipe or arrows to browse, the original file name and
// size, a checkbox to add the photo to the selection, and a button to save the
// full-quality photo (share sheet on iPhone, download elsewhere).
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dict } from '@/lib/transfer/i18n'
import ActionButton, { type ActionState } from './ActionButton'
import { fetchPhotoFile, haptic, photoUrl, sizeLabel, track, type DeviceMode } from './client'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './icons'
import type { ViewPhoto } from './TransferView'

interface Props {
  code: string
  photos: ViewPhoto[]
  index: number
  dict: Dict
  lang: string
  mode: DeviceMode
  selected: Set<number>
  onToggle: (idx: number) => void
  onIndex: (index: number) => void
  onClose: () => void
}

type SaveState = { idx: number; status: 'loading' | 'ready' | 'done'; file?: File } | null

export default function Lightbox({ code, photos, index, dict, lang, mode, selected, onToggle, onIndex, onClose }: Props) {
  const photo = photos[index]
  const [save, setSave] = useState<SaveState>(null)
  const touchX = useRef<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const go = useCallback(
    (delta: number) => {
      const next = index + delta
      if (next >= 0 && next < photos.length) onIndex(next)
    },
    [index, photos.length, onIndex]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = previous
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  // Loads the neighbours in advance so swiping feels instant.
  useEffect(() => {
    for (const n of [index - 1, index + 1]) {
      if (n >= 0 && n < photos.length) new window.Image().src = photoUrl(code, photos[n].idx, 'view')
    }
  }, [code, index, photos])

  const done = (idx: number) => {
    setSave({ idx, status: 'done' })
    haptic()
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setSave((s) => (s?.idx === idx && s.status === 'done' ? null : s)), 3000)
  }

  const share = async (idx: number, file: File) => {
    try {
      await navigator.share({ files: [file] })
      track(code, 'save', String(idx))
      done(idx)
    } catch {
      // Cancelled, or the phone wants a fresh tap after the download: the
      // photo stays ready for the next tap.
      setSave({ idx, status: 'ready', file })
    }
  }

  const onShare = async () => {
    const idx = photo.idx
    if (save?.idx === idx && save.status === 'ready' && save.file) return share(idx, save.file)
    if (save?.idx === idx && save.status === 'loading') return
    setSave({ idx, status: 'loading' })
    try {
      await share(idx, await fetchPhotoFile(code, idx, photo.name))
    } catch {
      setSave(null)
    }
  }

  const status = save?.idx === photo.idx ? save.status : null
  const state: ActionState = status === 'loading' ? 'busy' : status === 'ready' ? 'ready' : status === 'done' ? 'done' : 'idle'
  const label = status === 'done' ? dict.saved : status === 'ready' ? dict.saveNow : mode === 'share' ? dict.save : dict.download
  const isOn = selected.has(photo.idx)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.name}
      className="fixed inset-0 z-50 flex flex-col bg-[rgb(10,10,10)] text-white"
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)', animation: 'txFade 180ms ease-out' }}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <span className="min-w-[64px] text-[14px] font-light tabular-nums text-white/70">
          {index + 1} / {photos.length}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            role="checkbox"
            aria-checked={isOn}
            aria-label={dict.selectPhoto(photo.name)}
            onClick={() => onToggle(photo.idx)}
            className="tx-press flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-[7px] border transition-colors duration-150 ${
                isOn ? 'border-white bg-white text-[rgb(1,1,1)]' : 'border-white/50 text-transparent'
              }`}
            >
              <CheckIcon size={14} />
            </span>
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={dict.close}
            className="tx-press flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
          >
            <CloseIcon size={22} />
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-20"
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
        <img
          key={photo.idx}
          src={photoUrl(code, photo.idx, 'view')}
          alt={photo.name}
          width={photo.w}
          height={photo.h}
          className="max-h-full max-w-full object-contain"
          style={{ width: 'auto', height: 'auto', animation: 'txFade 200ms ease-out' }}
        />
        {index > 0 && (
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={dict.previous}
            className="tx-press absolute left-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:flex"
          >
            <ChevronLeftIcon size={24} />
          </button>
        )}
        {index < photos.length - 1 && (
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={dict.next}
            className="tx-press absolute right-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:flex"
          >
            <ChevronRightIcon size={24} />
          </button>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
        <p className="m-0 flex min-w-0 items-baseline gap-2 text-[14px]">
          <span className="truncate font-medium">{photo.name}</span>
          <span className="shrink-0 text-white/60">({sizeLabel(lang, photo.size)})</span>
        </p>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label={dict.previous}
            className="tx-press flex h-12 w-12 items-center justify-center rounded-full bg-white/10 disabled:opacity-30 sm:hidden"
          >
            <ChevronLeftIcon size={22} />
          </button>
          {mode === 'share' ? (
            <ActionButton state={state} label={label} tone="light" size="lg" onClick={() => void onShare()} />
          ) : (
            <ActionButton
              state={state}
              label={label}
              tone="light"
              size="lg"
              href={photoUrl(code, photo.idx, 'orig', true)}
              onClick={() => done(photo.idx)}
            />
          )}
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index === photos.length - 1}
            aria-label={dict.next}
            className="tx-press flex h-12 w-12 items-center justify-center rounded-full bg-white/10 disabled:opacity-30 sm:hidden"
          >
            <ChevronRightIcon size={22} />
          </button>
        </div>
      </div>
    </div>
  )
}
