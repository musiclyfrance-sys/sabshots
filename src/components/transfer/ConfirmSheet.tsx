'use client'

// The last step before Stripe, shared by every paid option of the delivery
// page (new date, retouching, tip). A sheet that rises from the bottom on a
// phone and a floating card on a computer, with a cross, "Cancel" and
// "Confirm and pay". Confirming shows a spinner while the Stripe page opens;
// if it fails, the message stays in the sheet and the client can retry.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ExtendTexts } from '@/lib/transfer/i18n-extend'
import { CloseIcon, LockIcon, SpinnerIcon } from './icons'

interface Props {
  t: ExtendTexts
  title: string
  price: string
  closing: boolean
  onConfirm: () => Promise<void>
  onClose: () => void
  onClosed: () => void
  children: ReactNode
}

export default function ConfirmSheet({ t, title, price, closing, onConfirm, onClose, onClosed, children }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    confirmRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = overflow
      previous?.focus?.({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  // Coming back from Stripe with the browser's back button can restore this
  // page from memory: the spinner must not stay stuck.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(false)
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  async function confirm() {
    if (busy) return
    setBusy(true)
    setError(false)
    try {
      await onConfirm()
    } catch {
      setBusy(false)
      setError(true)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-5">
      <div
        className={`absolute inset-0 bg-[rgba(16,18,24,0.32)] backdrop-blur-[6px] ${closing ? 'tx-backdrop-out' : 'tx-backdrop-in'}`}
        onClick={busy ? undefined : onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-confirm-title"
        className={`relative flex max-h-[92dvh] w-full max-w-[440px] flex-col overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 shadow-[0_-12px_48px_rgba(16,24,40,0.18)] sm:rounded-[28px] sm:px-6 sm:pt-5 sm:shadow-[0_30px_80px_-24px_rgba(16,24,40,0.4)] ${
          closing ? 'tx-confirm-out' : 'tx-confirm-in'
        }`}
        style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && closing) onClosed()
        }}
      >
        <span className="mx-auto mb-2 h-[5px] w-9 shrink-0 rounded-full bg-[rgb(222,224,230)] sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <h2 id="tx-confirm-title" className="m-0 pt-1.5 text-[21px] font-medium leading-[1.25] text-[rgb(1,1,1)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t.cancel}
            className="tx-press -mr-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[rgb(244,245,248)] text-[rgb(80,80,80)] hover:bg-[rgb(234,236,241)] disabled:opacity-40"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4">{children}</div>

        {error && (
          <p role="alert" className="m-0 mt-4 rounded-[14px] bg-[rgb(254,242,242)] px-4 py-3 text-[14px] leading-[1.45] text-[rgb(185,28,28)]">
            {t.payError}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="tx-press min-h-[52px] rounded-full bg-[rgb(244,245,248)] px-6 text-[16px] text-[rgb(1,1,1)] hover:bg-[rgb(234,236,241)] disabled:opacity-40 sm:flex-1"
          >
            {t.cancel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => void confirm()}
            aria-busy={busy}
            className="tx-press tx-shine inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[rgb(1,1,1)] px-6 text-[16px] font-medium text-white hover:opacity-90 sm:flex-[1.6]"
          >
            {busy ? (
              <>
                <SpinnerIcon size={18} />
                <span>{t.redirecting}</span>
              </>
            ) : (
              t.payNow(price)
            )}
          </button>
        </div>
        <p className="m-0 mt-3 flex items-center justify-center gap-1.5 text-center text-[12.5px] leading-[1.4] text-[rgb(124,124,124)]">
          <LockIcon size={13} />
          <span>{t.secure}</span>
        </p>
      </div>
    </div>
  )
}
