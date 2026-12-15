'use client'

// Full-screen photo picker for the retouching order, in the spirit of the
// Photos app: a tight grid, a tap selects (the photo shrinks a little and a
// check pops in), photos already ordered are dimmed. A frosted bar at the
// bottom counts the photos and the price live, fills up towards the minimum,
// then "Continue" opens the confirmation sheet and Stripe.
import { useEffect, useRef, useState } from 'react'
import { DAY, RETOUCH_KEEP_DAYS, RETOUCH_MIN, RETOUCH_UNIT, type Lang } from '@/lib/transfer/config'
import { formatDate, type Dict } from '@/lib/transfer/i18n'
import { formatPrice, type ExtendTexts } from '@/lib/transfer/i18n-extend'
import ConfirmSheet from './ConfirmSheet'
import { photoUrl, startCheckout } from './client'
import { CheckIcon, ClockIcon, CloseIcon, SparklesIcon } from './icons'
import type { ViewPhoto } from './TransferView'

interface Props {
  code: string
  lang: Lang
  dict: Dict
  t: ExtendTexts
  photos: ViewPhoto[]
  retouched: number[]
  mailOn: boolean
  expiresAt: number
  now: number
  closing: boolean
  onClose: () => void
  onClosed: () => void
}

export default function RetouchPicker({ code, lang, dict, t, photos, retouched, mailOn, expiresAt, now, closing, onClose, onClosed }: Props) {
  const done = new Set(retouched)
  const free = photos.filter((p) => !done.has(p.idx))
  const [picked, setPicked] = useState<Set<number>>(() => new Set())
  const [sheet, setSheet] = useState<'hidden' | 'open' | 'closing'>('hidden')
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  useEffect(() => {
    if (sheet !== 'hidden') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, onClose])

  const toggle = (idx: number) =>
    setPicked((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  const allPicked = free.length > 0 && picked.size === free.length
  const count = picked.size
  const ready = count >= RETOUCH_MIN
  const total = count * RETOUCH_UNIT
  const keepUntil = Math.max(expiresAt, now + RETOUCH_KEEP_DAYS * DAY)
  const chosen = photos.filter((p) => picked.has(p.idx))
  const unit = formatPrice(lang, RETOUCH_UNIT)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-retouch-title"
      className={`fixed inset-0 z-50 flex flex-col bg-white ${closing ? 'tx-page-out' : 'tx-page-in'}`}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && closing) onClosed()
      }}
    >
      <header className="border-b border-[rgb(238,239,243)] bg-white/90 backdrop-blur-xl" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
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
            <h2 id="tx-retouch-title" className="m-0 text-[17px] font-medium leading-[1.25] text-[rgb(1,1,1)]">
              {t.pickerTitle}
            </h2>
            <span className="truncate text-[13px] text-[rgb(124,124,124)]">{t.retouchPrice(unit, RETOUCH_MIN)}</span>
          </div>
          {free.length > 0 && (
            <button
              type="button"
              onClick={() => setPicked(allPicked ? new Set() : new Set(free.map((p) => p.idx)))}
              className="tx-press min-h-[44px] max-w-[42%] shrink-0 rounded-full px-3 text-right text-[14px] leading-[1.2] text-[rgb(1,1,1)] hover:bg-[rgb(244,245,248)]"
            >
              {allPicked ? dict.selectNone : dict.selectAll}
            </button>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <ul className="mx-auto m-0 grid w-full max-w-[1240px] list-none grid-cols-3 gap-[3px] p-[3px] pb-40 sm:grid-cols-4 sm:gap-1.5 sm:p-4 sm:pb-40 lg:grid-cols-6">
          {photos.map((p, i) => {
            const ordered = done.has(p.idx)
            const on = picked.has(p.idx)
            return (
              <li key={p.idx} className="[contain-intrinsic-size:auto_200px] [content-visibility:auto]">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={ordered || on}
                  aria-disabled={ordered}
                  aria-label={ordered ? `${p.name}, ${t.ordered}` : dict.selectPhoto(p.name)}
                  onClick={() => !ordered && toggle(p.idx)}
                  className={`relative block aspect-square w-full overflow-hidden sm:rounded-[10px] ${on ? 'bg-[rgb(236,238,244)]' : 'bg-[rgb(244,245,248)]'} ${ordered ? 'cursor-default' : ''}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
                  <img
                    src={photoUrl(code, p.idx, 'thumb')}
                    alt=""
                    width={p.w}
                    height={p.h}
                    loading={i < 18 ? 'eager' : 'lazy'}
                    decoding="async"
                    className={`tx-pick h-full w-full object-cover ${on ? 'scale-[0.88] rounded-[10px]' : ''} ${ordered ? 'opacity-40' : ''}`}
                  />
                  {ordered ? (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-medium text-[rgb(1,1,1)] backdrop-blur">
                      <SparklesIcon size={12} />
                      {t.ordered}
                    </span>
                  ) : (
                    <span
                      className={`absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150 ${
                        on ? 'border-white bg-[rgb(1,1,1)] text-white' : 'border-white bg-black/15 text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      {on && (
                        <span className="tx-check-in">
                          <CheckIcon size={13} />
                        </span>
                      )}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Live total */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        <div className="pointer-events-auto relative w-full max-w-[560px] overflow-hidden rounded-[24px] bg-white/85 shadow-[0_18px_50px_-12px_rgba(16,24,40,0.35)] ring-1 ring-[rgba(16,24,40,0.08)] backdrop-blur-xl">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[rgb(238,239,243)]" aria-hidden="true">
            <span
              className={`tx-fill absolute inset-0 origin-left ${ready ? 'bg-[rgb(37,211,102)]' : 'bg-[rgb(1,1,1)]'}`}
              style={{ transform: `scaleX(${Math.min(1, count / RETOUCH_MIN)})` }}
            />
          </span>
          <div className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
            <div className="flex min-w-0 flex-1 flex-col" aria-live="polite">
              <span className="flex items-baseline gap-2 text-[17px] font-medium text-[rgb(1,1,1)]">
                <span key={count} className="tx-tick tabular-nums">
                  {t.pickerCount(count)}
                </span>
                {count > 0 && (
                  <span key={`p${count}`} className="tx-tick tabular-nums text-[rgb(110,110,110)]">
                    {formatPrice(lang, total)}
                  </span>
                )}
              </span>
              <span className="truncate text-[13px] text-[rgb(124,124,124)]">
                {ready ? t.retouchPrice(unit, RETOUCH_MIN) : t.pickerLeft(RETOUCH_MIN - count)}
              </span>
            </div>
            <button
              type="button"
              disabled={!ready}
              onClick={() => setSheet('open')}
              className="tx-press inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-full bg-[rgb(1,1,1)] px-6 text-[15px] font-medium text-white hover:opacity-90 disabled:opacity-25"
            >
              {t.pickerContinue}
            </button>
          </div>
        </div>
      </div>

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
