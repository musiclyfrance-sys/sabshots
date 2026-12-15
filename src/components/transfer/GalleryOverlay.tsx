'use client'

// The gallery as its own page, opened from "See the photos": every photo with
// its original file name and size, a checkbox to pick favourites, and a bar
// at the bottom to download the selection or everything.
import { useCallback, useEffect, useRef } from 'react'
import type { Dict } from '@/lib/transfer/i18n'
import ActionButton, { type ActionState } from './ActionButton'
import { photoUrl, sizeLabel, type DeviceMode } from './client'
import { CheckIcon, CloseIcon, SparklesIcon } from './icons'
import type { ViewPhoto } from './TransferView'
import { useSaveJob } from './useSaveJob'

interface Props {
  code: string
  photos: ViewPhoto[]
  // Retouched photos delivered: they come first, under their own heading.
  sections: { retouched: string; all: string; badge: string } | null
  dict: Dict
  lang: string
  mode: DeviceMode
  zipCount: number
  closing: boolean
  selected: Set<number>
  onToggle: (idx: number) => void
  onSelectAll: () => void
  onClear: () => void
  onOpenPhoto: (index: number) => void
  onClose: () => void
  onClosed: () => void
  onComplete: () => void
}

export default function GalleryOverlay(props: Props) {
  const { code, photos, dict, lang, mode, selected, sections } = props
  const closeRef = useRef<HTMLButtonElement>(null)
  const { onComplete, onClear } = props

  const complete = useCallback(() => {
    onClear()
    onComplete()
  }, [onClear, onComplete])
  const job = useSaveJob({ code, mode, zipCount: props.zipCount, onComplete: complete })

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  // Position in the full list, used by the photo viewer.
  const position = new Map(photos.map((p, i) => [p.idx, i]))
  const groups = sections
    ? [
        { key: 'r', title: sections.retouched, group: photos.filter((p) => p.r) },
        { key: 'o', title: sections.all, group: photos.filter((p) => !p.r) },
      ]
    : [{ key: 'o', title: null, group: photos }]

  const chosen = selected.size > 0 ? photos.filter((p) => selected.has(p.idx)) : photos
  const bytes = chosen.reduce((sum, p) => sum + p.size, 0)
  const allSelected = selected.size === photos.length

  // A running iPhone job is dropped when the selection changes.
  const toggle = (idx: number) => {
    if (job.state.phase === 'ready' || job.state.phase === 'error') job.reset()
    props.onToggle(idx)
  }

  const s = job.state
  const buttonState: ActionState = s.phase === 'busy' ? 'busy' : s.phase === 'ready' ? 'ready' : s.phase === 'done' ? 'done' : 'idle'
  const buttonLabel =
    s.phase === 'ready'
      ? dict.saveNow
      : s.phase === 'done'
        ? dict.saved
        : s.phase === 'error'
          ? dict.retry
          : selected.size > 0
            ? dict.downloadSelected(selected.size)
            : dict.downloadAllShort

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dict.galleryTitle}
      className={`fixed inset-0 z-40 flex flex-col bg-[rgb(247,248,253)] ${props.closing ? 'tx-page-out' : 'tx-page-in'}`}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && props.closing) props.onClosed()
      }}
    >
      <header
        className="border-b border-[rgb(234,236,241)] bg-white/95 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex w-full max-w-[1240px] items-center gap-2 px-2 py-2 sm:px-6">
          <button
            ref={closeRef}
            type="button"
            onClick={props.onClose}
            aria-label={dict.close}
            className="tx-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[rgb(244,245,248)]"
          >
            <CloseIcon size={22} />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="m-0 truncate text-[17px] font-medium text-[rgb(1,1,1)]">{dict.galleryTitle}</h2>
            <span className="text-[13px] text-[rgb(124,124,124)]">{dict.photoCount(photos.length)}</span>
          </div>
          <button
            type="button"
            onClick={allSelected ? props.onClear : props.onSelectAll}
            className="tx-press min-h-[44px] shrink-0 rounded-full px-3 text-[14px] text-[rgb(1,1,1)] hover:bg-[rgb(244,245,248)]"
          >
            {allSelected ? dict.selectNone : dict.selectAll}
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {groups.map(({ key, title, group }) => (
          <section key={key} aria-label={title ?? undefined}>
            {title && (
              <h3 className="mx-auto m-0 w-full max-w-[1240px] px-3.5 pt-5 text-[15px] font-medium text-[rgb(1,1,1)] sm:px-6 sm:pt-7 sm:text-[17px]">
                {title} <span className="font-normal text-[rgb(124,124,124)]">{group.length}</span>
              </h3>
            )}
            <ul className="mx-auto m-0 grid w-full max-w-[1240px] list-none grid-cols-2 gap-2.5 p-2.5 sm:grid-cols-3 sm:gap-4 sm:p-6 lg:grid-cols-4">
              {group.map((p) => {
                const i = position.get(p.idx) ?? 0
                const isOn = selected.has(p.idx)
                return (
                  <li
                    key={p.idx}
                    id={`tx-card-${p.idx}`}
                    className="[contain-intrinsic-size:auto_320px] [content-visibility:auto]"
                  >
                    <div className="overflow-hidden rounded-[16px] bg-white sm:rounded-[20px]">
                      <button
                        type="button"
                        onClick={() => props.onOpenPhoto(i)}
                        className="tx-thumb relative block aspect-[4/5] w-full overflow-hidden bg-[rgb(232,234,240)]"
                        aria-label={p.name}
                      >
                        {p.r && sections && (
                          <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-medium text-[rgb(1,1,1)] shadow-[0_2px_8px_rgba(0,0,0,0.12)] backdrop-blur">
                            <SparklesIcon size={12} />
                            {sections.badge}
                          </span>
                        )}
                        {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
                        <img
                          src={photoUrl(code, p.idx, 'thumb')}
                          alt=""
                          width={p.w}
                          height={p.h}
                          loading={i < 8 ? 'eager' : 'lazy'}
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isOn}
                        aria-label={dict.selectPhoto(p.name)}
                        onClick={() => toggle(p.idx)}
                        className={`flex min-h-[52px] w-full items-center gap-2 px-3 py-2 text-left transition-colors duration-150 sm:px-4 ${
                          isOn ? 'bg-[rgb(1,1,1)] text-white' : 'text-[rgb(1,1,1)]'
                        }`}
                      >
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[13px] font-medium sm:text-[14px]">{p.name}</span>
                          <span className={`text-[12px] ${isOn ? 'text-white/70' : 'text-[rgb(124,124,124)]'}`}>{sizeLabel(lang, p.size)}</span>
                        </span>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border transition-colors duration-150 ${
                            isOn ? 'border-white bg-white text-[rgb(1,1,1)]' : 'border-[rgb(205,208,216)] bg-white text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          <CheckIcon size={14} />
                        </span>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      <div
        className="border-t border-[rgb(234,236,241)] bg-white"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="m-0 min-w-0 text-[15px] text-[rgb(1,1,1)]">
            <span className="font-medium">{dict.photoCount(chosen.length)}</span>{' '}
            <span className="text-[rgb(124,124,124)]">({sizeLabel(lang, bytes)})</span>
          </p>
          <ActionButton
            state={buttonState}
            label={buttonLabel}
            size="lg"
            onClick={() => void job.start(chosen, selected.size === 0)}
          />
        </div>
      </div>
    </div>
  )
}
