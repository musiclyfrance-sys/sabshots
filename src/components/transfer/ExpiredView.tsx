'use client'

// Page shown once the free days are over, while the photos are still kept.
// It leads with relief ("your photos are still here"), shows the session's
// cover photo behind frosted glass, counts down to the permanent deletion,
// then offers to reopen the gallery. One choice, one button, no pressure
// beyond the real deadline.
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Lang } from '@/lib/transfer/config'
import { formatDate, type Dict } from '@/lib/transfer/i18n'
import type { ExtendTexts } from '@/lib/transfer/i18n-extend'
import { WhatsAppGlyph } from '@/components/icons'
import { photoUrl, track } from './client'
import Countdown from './Countdown'
import PlanPicker from './PlanPicker'
import { ClockIcon, LinkIcon, LockIcon, PhotosIcon, ReceiptIcon, SpinnerIcon } from './icons'

interface Props {
  code: string
  lang: Lang
  dict: Dict
  t: ExtendTexts
  photoCount: number
  expiresAt: number
  graceUntil: number
  veilIdx: number | null
  serverNow: number
  paidReturn: boolean
  isAdmin: boolean
  whatsapp: string
  header: ReactNode
  footer: ReactNode
}

const RETRY_KEY = 'sabshots-pay-retry-'
const MAX_RETRIES = 5

export default function ExpiredView(props: Props) {
  const { code, lang, t } = props
  const [veilOk, setVeilOk] = useState(props.veilIdx !== null)
  const [slow, setSlow] = useState(false)
  const veil = props.veilIdx !== null ? photoUrl(code, props.veilIdx, 'thumb') : null

  useEffect(() => {
    if (props.isAdmin) return
    const key = `sabshots-transfer-open-${code}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    track(code, 'open', 'expired', lang)
  }, [code, lang, props.isAdmin])

  // Back from Stripe while the payment is still being confirmed: the page asks
  // again a few times (each reload checks with Stripe), then explains calmly.
  useEffect(() => {
    if (!props.paidReturn) return
    const key = RETRY_KEY + code
    const tries = Number(sessionStorage.getItem(key) ?? 0)
    if (tries >= MAX_RETRIES) {
      const id = setTimeout(() => setSlow(true), 0)
      return () => clearTimeout(id)
    }
    sessionStorage.setItem(key, String(tries + 1))
    const id = setTimeout(() => window.location.reload(), 2500)
    return () => clearTimeout(id)
  }, [code, props.paidReturn])

  // The deadline passed while the page was open: the server now shows the
  // "no longer available" page.
  const onDone = useCallback(() => {
    setTimeout(() => window.location.reload(), 1500)
  }, [])

  const perks: [ReactNode, string][] = [
    [<PhotosIcon key="p" size={20} />, t.perks[0]],
    [<LinkIcon key="l" size={20} />, t.perks[1]],
    [<ReceiptIcon key="r" size={20} />, t.perks[2]],
  ]

  return (
    <main className="relative flex min-h-screen flex-col overflow-x-clip bg-[rgb(247,248,253)]">
      {/* Soft colour of the session's cover photo behind the top of the page */}
      {veil && veilOk && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] overflow-hidden" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
          <img src={veil} alt="" className="tx-ambient h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-b from-[rgba(247,248,253,0.2)] via-[rgba(247,248,253,0.65)] to-[rgb(247,248,253)]" />
        </div>
      )}

      {props.isAdmin && (
        <div className="relative z-10 bg-[rgb(1,1,1)] px-4 py-2.5 text-center text-[13px] text-white">
          Aperçu administrateur : le client voit exactement cette page.
        </div>
      )}
      <div className="relative">{props.header}</div>

      <section className="relative mx-auto flex w-full max-w-[720px] flex-col items-center px-5 pt-10 text-center sm:px-8 sm:pt-14">
        <div className="tx-rise" style={{ ['--d' as string]: '0ms' }}>
          <FrostedPrint src={veilOk ? veil : null} onError={() => setVeilOk(false)} />
        </div>

        <span
          className="tx-rise mt-9 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-[13px] text-[rgb(90,90,90)] shadow-[0_0_0_1px_rgba(16,24,40,0.06)] backdrop-blur"
          style={{ ['--d' as string]: '80ms' }}
        >
          <ClockIcon size={14} />
          {t.eyebrow(formatDate(lang, props.expiresAt))}
        </span>

        <h1
          className="tx-rise m-0 mt-5 text-[clamp(34px,8.5vw,56px)] font-medium leading-[1.05] tracking-[-0.025em] text-[rgb(1,1,1)]"
          style={{ ['--d' as string]: '140ms' }}
        >
          {t.headline}
        </h1>
        <p
          className="tx-rise m-0 mt-4 max-w-[520px] text-[16px] leading-[1.6] text-[rgb(110,110,110)] sm:text-[17px]"
          style={{ ['--d' as string]: '200ms' }}
        >
          {t.lead(props.photoCount)}
        </p>

        {props.paidReturn && (
          <p
            role="status"
            className="tx-rise m-0 mt-6 inline-flex max-w-[520px] items-center gap-2.5 rounded-[18px] bg-white px-4 py-3 text-left text-[14px] leading-[1.5] text-[rgb(60,60,60)] shadow-[0_0_0_1px_rgba(16,24,40,0.06)]"
          >
            {!slow && <SpinnerIcon size={16} />}
            {slow ? t.confirmSlow : t.confirming}
          </p>
        )}

        <div className="tx-rise mt-11 w-full" style={{ ['--d' as string]: '260ms' }}>
          <Countdown start={props.expiresAt} until={props.graceUntil} serverNow={props.serverNow} t={t} onDone={onDone} />
        </div>
      </section>

      <section className="tx-rise relative mx-auto w-full max-w-[720px] px-5 pt-12 sm:px-8" style={{ ['--d' as string]: '340ms' }}>
        <div className="rounded-[28px] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05),0_24px_60px_-24px_rgba(16,24,40,0.28)] ring-1 ring-[rgb(234,236,241)] sm:p-8">
          <div className="mb-5 flex flex-col gap-1.5 sm:mb-6">
            <h2 className="m-0 text-[24px] font-medium leading-[1.2] text-[rgb(1,1,1)] sm:text-[28px]">{t.reopenTitle}</h2>
            <p className="m-0 text-[15px] leading-[1.5] text-[rgb(110,110,110)]">{t.reopenSub}</p>
          </div>
          <PlanPicker code={code} lang={lang} t={t} mode="reopen" from={props.serverNow} />
        </div>
      </section>

      <section className="tx-rise mx-auto w-full max-w-[720px] px-5 pt-8 sm:px-8" style={{ ['--d' as string]: '420ms' }}>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3 sm:gap-4">
          {perks.map(([icon, text]) => (
            <li key={text} className="flex items-center gap-3 rounded-[20px] px-2 py-1 text-left sm:flex-col sm:items-start sm:gap-2.5 sm:px-1">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[rgb(1,1,1)] shadow-[0_0_0_1px_rgba(16,24,40,0.07)]">
                {icon}
              </span>
              <span className="text-[14px] leading-[1.5] text-[rgb(90,90,90)]">{text}</span>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex justify-center">
          <a
            href={`https://wa.me/${props.whatsapp}?text=${encodeURIComponent(`https://www.sabshots.com/transfer/${code}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] text-[rgb(124,124,124)] no-underline hover:text-[rgb(1,1,1)]"
          >
            <WhatsAppGlyph size={15} />
            {props.dict.helpLink}
          </a>
        </div>
      </section>

      {props.footer}
    </main>
  )
}

// The cover photo as a print under frosted glass, with a lock, floating
// gently. Two blank prints behind it suggest the rest of the session.
function FrostedPrint({ src, onError }: { src: string | null; onError: () => void }) {
  return (
    <div className="tx-float relative h-[188px] w-[150px] sm:h-[212px] sm:w-[170px]" aria-hidden="true">
      <span className="absolute inset-0 -translate-x-[22px] translate-y-[6px] -rotate-[9deg] rounded-[16px] border-[5px] border-white bg-[rgb(232,234,240)] shadow-[0_10px_30px_-10px_rgba(16,24,40,0.25)]" />
      <span className="absolute inset-0 translate-x-[22px] translate-y-[6px] rotate-[8deg] rounded-[16px] border-[5px] border-white bg-[rgb(236,238,243)] shadow-[0_10px_30px_-10px_rgba(16,24,40,0.25)]" />
      <span className="absolute inset-0 overflow-hidden rounded-[16px] border-[5px] border-white bg-[rgb(225,228,235)] shadow-[0_22px_50px_-16px_rgba(16,24,40,0.45)]">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker
          <img src={src} alt="" width={170} height={212} className="tx-veil h-full w-full object-cover" onError={onError} />
        )}
        <span className="absolute inset-0 bg-white/20" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/85 text-[rgb(1,1,1)] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] backdrop-blur-md">
            <LockIcon size={24} />
          </span>
        </span>
      </span>
    </div>
  )
}
