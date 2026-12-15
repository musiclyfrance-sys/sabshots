'use client'

// "Your gallery": the end date of the open gallery and the paid new dates.
// A timeline runs from today to the furthest date on offer; pointing at a
// date (or opening it) stretches the line to it, so the client sees the time
// they gain before paying. Each date opens the confirmation sheet, then
// Stripe. Only dates longer than the one already bought are offered; once the
// longest is bought, the block simply shows the end date.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { BEST_PLAN_DAYS, DAY, EXTEND_PLANS, type ExtendPlan, type Lang } from '@/lib/transfer/config'
import { firstOfMonth, formatDate } from '@/lib/transfer/i18n'
import { formatPrice, type ExtendTexts } from '@/lib/transfer/i18n-extend'
import ConfirmSheet from './ConfirmSheet'
import { startCheckout, track } from './client'
import { ArrowRightIcon, CalendarIcon, CheckIcon, ChevronRightIcon } from './icons'

interface Props {
  code: string
  lang: Lang
  t: ExtendTexts
  expiresAt: number
  maxPaidDays: number
  photoCount: number
  now: number
}

type SheetState = { plan: ExtendPlan; closing: boolean } | null

// "lundi 5 janvier", "Monday, January 5", "Montag, 5. Januar"...
function longDate(lang: Lang, ms: number, capital = false): string {
  const s = firstOfMonth(lang, new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(ms))
  return capital ? s.charAt(0).toUpperCase() + s.slice(1) : s
}
function shortDate(lang: Lang, ms: number): string {
  return firstOfMonth(lang, new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }).format(ms))
}

export default function ExpirySection({ code, lang, t, expiresAt, maxPaidDays, photoCount, now }: Props) {
  const plans = EXTEND_PLANS.filter((p) => p.days > maxPaidDays)
  const [hover, setHover] = useState<number | null>(null)
  const [sheet, setSheet] = useState<SheetState>(null)
  const [shown, setShown] = useState(false)
  const bar = useRef<HTMLDivElement>(null)

  // The line fills up the first time the block comes into view.
  useEffect(() => {
    const el = bar.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setShown(true)
        io.disconnect()
      },
      { threshold: 0.4 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const target = (days: number) => expiresAt + days * DAY
  const last = plans.length ? target(plans[plans.length - 1].days) : expiresAt
  const span = Math.max(last - now, DAY)
  const ratio = (ms: number) => Math.min(1, Math.max(0.04, (ms - now) / span))

  const previewDays = sheet?.plan.days ?? hover
  const end = previewDays ? target(previewDays) : expiresAt
  const base = shown ? ratio(expiresAt) : 0
  const reach = shown ? ratio(end) : 0
  const pct = reach * 100

  const open = (plan: ExtendPlan) => {
    setSheet({ plan, closing: false })
    track(code, 'offer', `date-${plan.days}`, lang)
  }

  return (
    <section className="mx-auto w-full max-w-[720px] px-5 pt-6 sm:px-8" aria-labelledby="tx-expiry-title">
      <div className="rounded-[28px] bg-white p-5 ring-1 ring-[rgb(234,236,241)] sm:p-8">
        <p className="m-0 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.08em] text-[rgb(124,124,124)]">
          <CalendarIcon size={15} />
          {t.galleryEyebrow}
        </p>
        <h2 id="tx-expiry-title" className="m-0 mt-2 text-balance text-[24px] font-medium leading-[1.2] text-[rgb(1,1,1)] sm:text-[28px]">
          {t.availableTitle(formatDate(lang, expiresAt))}
        </h2>
        {plans.length > 0 && <p className="m-0 mt-1.5 text-[15px] leading-[1.5] text-[rgb(110,110,110)]">{t.changeDate}</p>}

        {plans.length > 0 && (
          <>
            {/* Timeline: today on the left, the furthest date on the right. */}
            <div ref={bar} className="mt-7 select-none" aria-hidden="true">
              <div className="relative h-[26px]">
                <div className="tx-follow absolute inset-0" style={{ transform: `translateX(${pct}%)` }}>
                  <span
                    className={`tx-follow absolute bottom-0 left-0 whitespace-nowrap rounded-full px-2.5 py-[5px] text-[12px] font-medium leading-none transition-colors duration-200 ${
                      previewDays ? 'bg-[rgb(1,1,1)] text-white' : 'bg-[rgb(244,245,248)] text-[rgb(1,1,1)]'
                    }`}
                    style={{ transform: `translateX(-${pct}%)` }}
                  >
                    {shortDate(lang, end)}
                  </span>
                </div>
              </div>
              <div className="relative mt-2 h-[6px] overflow-hidden rounded-full bg-[rgb(238,239,243)]">
                <span className="tx-fill absolute inset-0 origin-left rounded-full bg-[rgba(37,211,102,0.45)]" style={{ transform: `scaleX(${reach})` }} />
                <span className="tx-fill absolute inset-0 origin-left rounded-full bg-[rgb(1,1,1)]" style={{ transform: `scaleX(${base})` }} />
              </div>
              <div className="relative mt-1.5 h-[8px]">
                {plans.map((p) => (
                  <span
                    key={p.days}
                    className={`absolute top-0 h-[5px] w-[5px] -translate-x-1/2 rounded-full transition-colors duration-200 ${
                      previewDays === p.days ? 'bg-[rgb(1,1,1)]' : 'bg-[rgb(205,208,216)]'
                    }`}
                    style={{ left: `${ratio(target(p.days)) * 100}%` }}
                  />
                ))}
              </div>
              <div className="flex justify-between text-[12px] text-[rgb(124,124,124)]">
                <span>{t.today}</span>
                <span>{shortDate(lang, last)}</span>
              </div>
            </div>

            {/* Current date and the dates on offer, like a settings list. */}
            <ul className="m-0 mt-6 list-none overflow-hidden rounded-[20px] p-0 ring-1 ring-[rgb(234,236,241)]">
              <li className="flex min-h-[64px] items-center gap-3 bg-[rgb(250,250,252)] px-4">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-medium text-[rgb(1,1,1)]">{longDate(lang, expiresAt, true)}</span>
                  <span className="text-[13px] text-[rgb(124,124,124)]">{t.currentDate}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[13px] text-[rgb(124,124,124)]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[rgb(1,1,1)] text-white">
                    <CheckIcon size={12} />
                  </span>
                  {t.included}
                </span>
              </li>
              {plans.map((p, i) => (
                <li key={p.days} className="tx-rise border-t border-[rgb(238,239,243)]" style={{ '--d': `${120 + i * 70}ms` } as CSSProperties}>
                  <button
                    type="button"
                    onClick={() => open(p)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(p.days)}
                    onPointerLeave={() => setHover(null)}
                    onFocus={() => setHover(p.days)}
                    onBlur={() => setHover(null)}
                    className="tx-row group flex min-h-[68px] w-full items-center gap-3 bg-white px-4 text-left"
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[15px] font-medium text-[rgb(1,1,1)]">{longDate(lang, target(p.days), true)}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-[rgb(124,124,124)]">
                        {t.plusDays(p.days)}
                        {p.days === BEST_PLAN_DAYS && <span className="font-medium text-[rgb(22,150,72)]">{t.bestValue}</span>}
                      </span>
                    </span>
                    <span className="tx-price rounded-full bg-[rgb(244,245,248)] px-3 py-1.5 text-[14px] font-medium tabular-nums text-[rgb(1,1,1)]">
                      +{formatPrice(lang, p.amount)}
                    </span>
                    <span className="text-[rgb(180,182,190)] transition-transform duration-200 group-hover:translate-x-0.5">
                      <ChevronRightIcon size={16} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {sheet && (
        <ConfirmSheet
          t={t}
          title={t.extendConfirmTitle}
          price={formatPrice(lang, sheet.plan.amount)}
          closing={sheet.closing}
          onConfirm={() => startCheckout(code, { kind: 'extend', days: sheet.plan.days }, lang).then(() => {})}
          onClose={() => setSheet((s) => (s ? { ...s, closing: true } : s))}
          onClosed={() => setSheet(null)}
        >
          <div className="flex items-stretch gap-2 rounded-[20px] bg-[rgb(247,248,253)] p-2">
            <div className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] px-2 py-3 text-center">
              <span className="text-[12px] text-[rgb(124,124,124)]">{t.currentDate}</span>
              <span className="text-[16px] text-[rgb(124,124,124)] line-through decoration-[rgb(190,192,200)]">{formatDate(lang, expiresAt)}</span>
            </div>
            <span className="flex items-center text-[rgb(124,124,124)]">
              <ArrowRightIcon size={18} />
            </span>
            <div className="tx-card-in flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] bg-white px-2 py-3 text-center shadow-[0_6px_20px_-10px_rgba(16,24,40,0.3)] ring-1 ring-[rgb(234,236,241)]">
              <span className="text-[12px] font-medium text-[rgb(22,150,72)]">{t.plusDays(sheet.plan.days)}</span>
              <span className="text-[17px] font-medium text-[rgb(1,1,1)]">{formatDate(lang, target(sheet.plan.days))}</span>
            </div>
          </div>
          <p className="m-0 text-[15px] leading-[1.55] text-[rgb(90,90,90)]">
            {t.extendConfirmText(photoCount, longDate(lang, target(sheet.plan.days)))}
          </p>
        </ConfirmSheet>
      )}
    </section>
  )
}
