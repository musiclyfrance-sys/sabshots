'use client'

// Photo picker for the retouching order. It looks exactly like the gallery
// ("See the photos"): same cards with the file name and size, a tap on a photo
// opens it full screen, the row under it selects it. Photos already ordered
// carry a badge and cannot be picked again. The bar at the bottom counts the
// photos and the price live, fills up towards the minimum, then "Continue"
// opens the confirmation sheet and Stripe.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DAY, RETOUCH_KEEP_DAYS, RETOUCH_MIN, RETOUCH_UNIT, type Lang } from '@/lib/transfer/config'
import { formatDate, type Dict } from '@/lib/transfer/i18n'
import { formatPrice, type ExtendTexts } from '@/lib/transfer/i18n-extend'
import ConfirmSheet from './ConfirmSheet'
import Lightbox from './Lightbox'
import { photoUrl, sizeLabel, startCheckout, type DeviceMode } from './client'
import { CheckIcon, ClockIcon, CloseIcon, SparklesIcon } from './icons'
import type { ViewPhoto } from './TransferView'

interface Props {
  code: string
  lang: Lang
  dict: Dict
  t: ExtendTexts
  mode: DeviceMode
  photos: ViewPhoto[]
  retouched: number[]
  mailOn: boolean
  expiresAt: number
  now: number
  closing: boolean
  onClose: () => void
  onClosed: () => void
}

const PHOTO_TX = 'retouch-photo'

export default function RetouchPicker(props: Props) {
  const { code, lang, dict, t, mode, photos, retouched, mailOn, expiresAt, now, closing, onClose, onClosed } = props
  const done = useMemo(() => new Set(retouched), [retouched])
  const free = photos.filter((p) => !done.has(p.idx))
  const [picked, setPicked] = useState<Set<number>>(() => new Set())
  const [sheet, setSheet] = useState<'hidden' | 'open' | 'closing'>('hidden')
  const [photoIndex, setPhotoIndex] = useState<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const lastPhoto = useRef<number | null>(null)

  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  // The photo viewer has its own history entry: the back button closes it
  // and stays in the picker.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if ((e.state as { tx?: string } | null)?.tx === PHOTO_TX) return
      setPhotoIndex(null)
      const idx = lastPhoto.current
      if (idx !== null) {
        lastPhoto.current = null
        requestAnimationFrame(() => document.getElementById(`tx-pick-${idx}`)?.scrollIntoView({ block: 'nearest' }))
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Escape closes the picker on a computer (the viewer handles its own).
  useEffect(() => {
    if (sheet !== 'hidden' || photoIndex !== null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, photoIndex, onClose])

  const toggle = useCallback(
    (idx: number) => {
      if (done.has(idx)) return
      setPicked((prev) => {
        const next = new Set(prev)
        if (next.has(idx)) next.delete(idx)
        else next.add(idx)
        return next
      })
    },
    [done]
  )

  const openPhoto = (index: number) => {
    window.history.pushState({ tx: PHOTO_TX }, '')
    lastPhoto.current = photos[index].idx
    setPhotoIndex(index)
  }
  const showPhoto = useCallback(
    (index: number) => {
      lastPhoto.current = photos[index].idx
      setPhotoIndex(index)
    },
    [photos]
  )
  const closePhoto = useCallback(() => {
    if ((window.history.state as { tx?: string } | null)?.tx === PHOTO_TX) window.history.back()
    else setPhotoIndex(null)
  }, [])

  const allPicked = free.length > 0 && picked.size === free.length
  const count = picked.size
  const ready = count >= RETOUCH_MIN
  const total = count * RETOUCH_UNIT
  const keepUntil = Math.max(expiresAt, now + RETOUCH_KEEP_DAYS * DAY)
  const chosen = photos.filter((p) => picked.has(p.idx))
  const unit = formatPrice(lang, RETOUCH_UNIT)
  // In the viewer, photos already ordered show as ticked.
  const viewerSelected = new Set([...picked, ...retouched])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-retouch-title"
      className={`fixed inset-0 z-50 flex flex-col bg-[rgb(247,248,253)] ${closing ? 'tx-page-out' : 'tx-page-in'}`}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && closing) onClosed()
      }}
    >
      <header className="border-b border-[rgb(234,236,241)] bg-white/95 backdrop-blur" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex w-full max-w-[1240px] items-center gap-2 px-2 py-2 sm:px-6">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={dict.close}
            className="tx-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[rgb(244,245,248)]"
          >
            <CloseIcon size={22} />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 id="tx-retouch-title" className="m-0 truncate text-[17px] font-medium text-[rgb(1,1,1)]">
              {t.pickerTitle}
            </h2>
            <span className="truncate text-[13px] text-[rgb(124,124,124)]">{t.retouchPrice(unit, RETOUCH_MIN)}</span>
          </div>
          {free.length > 0 && (
            <button
              type="button"
              onClick={() => setPicked(allPicked ? new Set() : new Set(free.map((p) => p.idx)))}
              className="tx-press min-h-[44px] shrink-0 rounded-full px-3 text-[14px] text-[rgb(1,1,1)] hover:bg-[rgb(244,245,248)]"
            >
              {allPicked ? dict.selectNone : dict.selectAll}
            </button>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <ul className="mx-auto m-0 grid w-full max-w-[1240px] list-none grid-cols-2 gap-2.5 p-2.5 sm:grid-cols-3 sm:gap-4 sm:p-6 lg:grid-cols-4">
          {photos.map((p, i) => {
            const ordered = done.has(p.idx)
            const isOn = picked.has(p.idx)
            return (
              <li key={p.idx} id={`tx-pick-${p.idx}`} className="[contain-intrinsic-size:auto_320px] [content-visibility:auto]">
                <div className="overflow-hidden rounded-[16px] bg-white sm:rounded-[20px]">
                  <button
                    type="button"
                    onClick={() => openPhoto(i)}
                    className="tx-thumb relative block aspect-[4/5] w-full overflow-hidden bg-[rgb(232,234,240)]"
                    aria-label={p.name}
                  >
                    {ordered && (
                      <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-medium text-[rgb(1,1,1)] shadow-[0_2px_8px_rgba(0,0,0,0.12)] backdrop-blur">
                        <SparklesIcon size={12} />
                        {t.ordered}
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
                    aria-checked={ordered || isOn}
                    aria-disabled={ordered}
                    aria-label={ordered ? `${p.name}, ${t.ordered}` : dict.selectPhoto(p.name)}
                    onClick={() => toggle(p.idx)}
                    className={`flex min-h-[52px] w-full items-center gap-2 px-3 py-2 text-left transition-colors duration-150 sm:px-4 ${
                      isOn ? 'bg-[rgb(1,1,1)] text-white' : 'text-[rgb(1,1,1)]'
                    } ${ordered ? 'cursor-default' : ''}`}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[13px] font-medium sm:text-[14px]">{p.name}</span>
                      <span className={`text-[12px] ${isOn ? 'text-white/70' : 'text-[rgb(124,124,124)]'}`}>{sizeLabel(lang, p.size)}</span>
                    </span>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border transition-colors duration-150 ${
                        isOn
                          ? 'border-white bg-white text-[rgb(1,1,1)]'
                          : ordered
                            ? 'border-[rgb(226,228,234)] bg-[rgb(244,245,248)] text-[rgb(170,172,180)]'
                            : 'border-[rgb(205,208,216)] bg-white text-transparent'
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
      </div>

      {/* Live total */}
      <div className="relative border-t border-[rgb(234,236,241)] bg-white" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <span className="absolute inset-x-0 -top-px h-[3px] overflow-hidden bg-[rgb(238,239,243)]" aria-hidden="true">
          <span
            className={`tx-fill absolute inset-0 origin-left ${ready ? 'bg-[rgb(37,211,102)]' : 'bg-[rgb(1,1,1)]'}`}
            style={{ transform: `scaleX(${Math.min(1, count / RETOUCH_MIN)})` }}
          />
        </span>
        <div className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-col" aria-live="polite">
            <p className="m-0 text-[15px] text-[rgb(1,1,1)]">
              <span key={count} className="tx-tick inline-block font-medium tabular-nums">
                {t.pickerCount(count)}
              </span>
              {count > 0 && <span className="tabular-nums text-[rgb(124,124,124)]"> ({formatPrice(lang, total)})</span>}
            </p>
            <span className="truncate text-[13px] text-[rgb(124,124,124)]">
              {ready ? t.retouchPrice(unit, RETOUCH_MIN) : t.pickerLeft(RETOUCH_MIN - count)}
            </span>
          </div>
          <button
            type="button"
            disabled={!ready}
            onClick={() => setSheet('open')}
            className="tx-press inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-full bg-[rgb(1,1,1)] px-6 text-[15px] text-white hover:opacity-85 disabled:cursor-default disabled:opacity-25"
          >
            {t.pickerContinue}
          </button>
        </div>
      </div>

      {photoIndex !== null && photos[photoIndex] && (
        <Lightbox
          code={code}
          photos={photos}
          index={photoIndex}
          dict={dict}
          lang={lang}
          mode={mode}
          selected={viewerSelected}
          onToggle={toggle}
          onIndex={showPhoto}
          onClose={closePhoto}
        />
      )}

      {sheet !== 'hidden' && (
        <ConfirmSheet
          t={t}
          title={t.retouchConfirmTitle}
          price={formatPrice(lang, total)}
          closing={sheet === 'closing'}
          onConfirm={() => startCheckout(code, { kind: 'retouch', items: chosen.map((p) => p.idx) }, lang).then(() => {})}
          onClose={() => setSheet('closing')}
          onClosed={() => setSheet('hidden')}
        >
          <div className="flex items-center gap-4">
            <span className="flex shrink-0 pl-3" aria-hidden="true">
              {chosen.slice(0, 4).map((p, i) => (
                <span
                  key={p.idx}
                  className="tx-card-in -ml-3 block h-[58px] w-[46px] overflow-hidden rounded-[10px] border-2 border-white bg-[rgb(232,234,240)] shadow-[0_4px_12px_rgba(0,0,0,0.12)]"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
                  <img src={photoUrl(code, p.idx, 'thumb')} alt="" width={p.w} height={p.h} className="h-full w-full object-cover" />
                </span>
              ))}
            </span>
            <span className="flex flex-col">
              <span className="text-[17px] font-medium text-[rgb(1,1,1)]">{t.pickerCount(count)}</span>
              <span className="text-[13px] text-[rgb(124,124,124)]">{t.retouchBadge}</span>
            </span>
          </div>
          <p className="m-0 text-[15px] leading-[1.55] text-[rgb(90,90,90)]">{t.retouchConfirmText(count, mailOn)}</p>
          <p className="m-0 flex items-start gap-2 rounded-[14px] bg-[rgb(247,248,253)] px-3.5 py-3 text-[14px] leading-[1.45] text-[rgb(70,70,70)]">
            <span className="mt-px text-[rgb(124,124,124)]">
              <ClockIcon size={16} />
            </span>
            {t.retouchKeep(formatDate(lang, keepUntil))}
          </p>
          <div className="flex items-baseline justify-between border-t border-[rgb(238,239,243)] pt-3.5">
            <span className="text-[15px] text-[rgb(110,110,110)]">
              {t.total}
              <span className="ml-2 text-[13px] tabular-nums text-[rgb(150,150,150)]">
                {count} × {unit}
              </span>
            </span>
            <span className="text-[20px] font-medium tabular-nums text-[rgb(1,1,1)]">{formatPrice(lang, total)}</span>
          </div>
        </ConfirmSheet>
      )}
    </div>
  )
}
