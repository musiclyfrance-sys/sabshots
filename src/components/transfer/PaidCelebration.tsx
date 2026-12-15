'use client'

// Back from Stripe with the order applied (new date, retouching, tip): a
// calm confirmation card. A circle draws itself, the check follows, a soft
// green ring breathes out, then the client goes straight to the photos. The "?paid=" part of the
// address is removed so a reload or a shared link never shows it again.
import { useEffect, useRef } from 'react'
import { retouchDueAt, type Lang, type PaymentKind } from '@/lib/transfer/config'
import { formatDate, formatDay } from '@/lib/transfer/i18n'
import type { ExtendTexts } from '@/lib/transfer/i18n-extend'
import { haptic } from './client'

interface Props {
  code: string
  lang: Lang
  t: ExtendTexts
  expiresAt: number
  order: PaidOrder
  mailOn: boolean
  closing: boolean
  onClose: () => void
  onClosed: () => void
}

export interface PaidOrder {
  kind: PaymentKind
  qty: number
  amount: number
  paidAt: number
}

export default function PaidCelebration({ code, lang, t, expiresAt, order, mailOn, closing, onClose, onClosed }: Props) {
  const title = order.kind === 'retouch' ? t.successRetouchTitle : order.kind === 'tip' ? t.successTipTitle : t.successTitle
  const text =
    order.kind === 'retouch'
      ? t.successRetouchText(order.qty, formatDay(lang, retouchDueAt(order.paidAt)), mailOn)
      : order.kind === 'tip'
        ? t.successTipText
        : t.successText(formatDate(lang, expiresAt))
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.delete('paid')
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    sessionStorage.removeItem(`sabshots-pay-retry-${code}`)
    const id = setTimeout(haptic, 900)
    button.current?.focus({ preventScroll: true })
    return () => clearTimeout(id)
  }, [code])

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-5">
      <div className={`absolute inset-0 bg-[rgba(247,248,253,0.72)] backdrop-blur-xl ${closing ? 'tx-backdrop-out' : 'tx-backdrop-in'}`} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-paid-title"
        className={`relative flex w-full max-w-[400px] flex-col items-center gap-5 rounded-[32px] bg-white px-6 pb-6 pt-9 text-center shadow-[0_30px_80px_-24px_rgba(16,24,40,0.35)] ring-1 ring-[rgb(234,236,241)] ${
          closing ? 'tx-page-out' : 'tx-card-in'
        }`}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && closing) onClosed()
        }}
      >
        <span className="relative flex h-[72px] w-[72px] items-center justify-center" aria-hidden="true">
          <span className="tx-glow absolute inset-0 rounded-full border-2 border-[rgb(37,211,102)]" />
          <svg width="72" height="72" viewBox="0 0 52 52" fill="none">
            <circle className="tx-draw-circle" cx="26" cy="26" r="24" stroke="rgb(37,211,102)" strokeWidth="2.5" strokeLinecap="round" transform="rotate(-90 26 26)" />
            <path className="tx-draw-check" d="M15.5 26.5l7 7 14-15" stroke="rgb(1,1,1)" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="flex flex-col gap-2">
          <h2 id="tx-paid-title" className="m-0 text-[24px] font-medium leading-[1.2] text-[rgb(1,1,1)]">
            {title}
          </h2>
          <p className="m-0 text-[15px] leading-[1.55] text-[rgb(110,110,110)]">{text}</p>
        </div>
        <button
          ref={button}
          type="button"
          onClick={onClose}
          className="tx-press mt-1 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[rgb(1,1,1)] px-6 text-[16px] text-white hover:opacity-90"
        >
          {t.successCta}
        </button>
      </div>
    </div>
  )
}
