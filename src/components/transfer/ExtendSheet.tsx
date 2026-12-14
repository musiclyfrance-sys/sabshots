'use client'

// While the gallery is still open: a quiet note under the download button
// ("2 days 14 hours left to download"), and on the last three days a small
// "Extend" link opening this sheet with the same three plans. The days are
// added to the current end date, nothing is lost by extending early.
import { useEffect, useRef, useState } from 'react'
import { EXPIRING_SOON_MS, type Lang } from '@/lib/transfer/config'
import { formatDate, type Dict } from '@/lib/transfer/i18n'
import { formatLeft, type ExtendTexts } from '@/lib/transfer/i18n-extend'
import PlanPicker from './PlanPicker'
import { ClockIcon, CloseIcon } from './icons'
import { useNow } from './useNow'

interface NoteProps {
  lang: Lang
  dict: Dict
  t: ExtendTexts
  expiresAt: number
  serverNow: number
  canExtend: boolean
  onExtend: () => void
}

export function ExpiryNote({ lang, dict, t, expiresAt, serverNow, canExtend, onExtend }: NoteProps) {
  const now = useNow(serverNow)
  const left = expiresAt - now
  const reloaded = useRef(false)

  // The link expired while the page was open: show the expired page.
  useEffect(() => {
    if (left > 0 || reloaded.current) return
    reloaded.current = true
    setTimeout(() => window.location.reload(), 1500)
  }, [left])

  const soon = left < EXPIRING_SOON_MS
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1.5 gap-y-1.5 py-1 text-[13px] ${soon ? 'text-[rgb(60,60,60)]' : 'text-[rgb(124,124,124)]'}`}>
      <ClockIcon size={14} />
      <span className="tabular-nums">{soon ? t.soonLeft(formatLeft(t, left)) : dict.availableUntil(formatDate(lang, expiresAt))}</span>
      {soon && canExtend && (
        <button
          type="button"
          onClick={onExtend}
          className="tx-press ml-0.5 inline-flex h-8 items-center rounded-full border border-[rgb(220,222,228)] bg-white px-3 text-[13px] font-medium text-[rgb(1,1,1)] hover:border-[rgb(1,1,1)]"
        >
          {t.extendLink}
        </button>
      )}
    </span>
  )
}

interface SheetProps {
  code: string
  lang: Lang
  dict: Dict
  t: ExtendTexts
  expiresAt: number
  closing: boolean
  onClose: () => void
  onClosed: () => void
}

export default function ExtendSheet({ code, lang, dict, t, expiresAt, closing, onClose, onClosed }: SheetProps) {
  const panel = useRef<HTMLDivElement>(null)
  const [from] = useState(() => Math.max(expiresAt, Date.now()))

  useEffect(() => {
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
      <div className={`absolute inset-0 bg-[rgba(10,12,16,0.38)] backdrop-blur-[2px] ${closing ? 'tx-backdrop-out' : 'tx-backdrop-in'}`} onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-extend-title"
        tabIndex={-1}
        className={`relative w-full max-w-[640px] rounded-t-[28px] bg-white px-5 pt-5 outline-none sm:rounded-[28px] sm:p-8 ${
          closing ? 'tx-sheet-out' : 'tx-sheet-in'
        }`}
        style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && closing) onClosed()
        }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[rgb(225,227,232)] sm:hidden" aria-hidden="true" />
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <h2 id="tx-extend-title" className="m-0 text-[22px] font-medium leading-[1.2] text-[rgb(1,1,1)] sm:text-[26px]">
              {t.extendTitle}
            </h2>
            <p className="m-0 text-[15px] leading-[1.5] text-[rgb(110,110,110)]">{t.extendSub(formatDate(lang, expiresAt))}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.close}
            className="tx-press -mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[rgb(110,110,110)] hover:bg-[rgb(244,245,248)]"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <PlanPicker code={code} lang={lang} t={t} mode="extend" from={from} />
      </div>
    </div>
  )
}
