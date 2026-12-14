'use client'

// The three extension plans and the one payment button. The best value per
// day is preselected and labelled as such, the other two stay one tap away.
// Rows on a phone, three cards side by side on a computer. Each plan shows the
// exact date it runs to, which is easier to picture than a number of days.
import { useState } from 'react'
import { BEST_PLAN_DAYS, DAY, EXTEND_PLANS, type Lang } from '@/lib/transfer/config'
import { formatDate } from '@/lib/transfer/i18n'
import { formatPrice, type ExtendTexts } from '@/lib/transfer/i18n-extend'
import { LockIcon, SpinnerIcon } from './icons'

interface Props {
  code: string
  lang: Lang
  t: ExtendTexts
  mode: 'reopen' | 'extend'
  from: number // the chosen days are counted from this date
}

export default function PlanPicker({ code, lang, t, mode, from }: Props) {
  const [days, setDays] = useState<number>(BEST_PLAN_DAYS)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const plan = EXTEND_PLANS.find((p) => p.days === days) ?? EXTEND_PLANS[EXTEND_PLANS.length - 1]
  const price = formatPrice(lang, plan.amount)

  const pay = async () => {
    if (busy) return
    setBusy(true)
    setError(false)
    try {
      const res = await fetch(`/api/t/${code}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: plan.days, lang }),
      })
      const data = (await res.json().catch(() => ({}))) as { url?: string }
      if (!res.ok || !data.url) throw new Error(String(res.status))
      window.location.assign(data.url)
    } catch {
      setBusy(false)
      setError(true)
    }
  }

  // Arrow keys move the choice, like native radio buttons.
  const onKey = (e: React.KeyboardEvent) => {
    const i = EXTEND_PLANS.findIndex((p) => p.days === days)
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = EXTEND_PLANS[(i + step + EXTEND_PLANS.length) % EXTEND_PLANS.length]
    setDays(next.days)
    document.getElementById(`tx-plan-${next.days}`)?.focus()
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label={mode === 'reopen' ? t.reopenTitle : t.extendTitle} className="grid gap-2.5 sm:grid-cols-3" onKeyDown={onKey}>
        {EXTEND_PLANS.map((p) => {
          const checked = p.days === days
          const best = p.days === BEST_PLAN_DAYS
          return (
            <button
              key={p.days}
              id={`tx-plan-${p.days}`}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={`${t.planName(p.days)}, ${t.planUntil(formatDate(lang, from + p.days * DAY))}, ${formatPrice(lang, p.amount)}${best ? `, ${t.bestValue}` : ''}`}
              tabIndex={checked ? 0 : -1}
              onClick={() => setDays(p.days)}
              className={`tx-plan relative flex min-h-[64px] items-center gap-3.5 rounded-[20px] px-4 py-3.5 text-left sm:min-h-[148px] sm:flex-col sm:items-start sm:gap-2 sm:p-5 ${
                checked
                  ? 'bg-white shadow-[0_0_0_2px_rgb(1,1,1),0_10px_30px_-14px_rgba(16,24,40,0.35)]'
                  : 'bg-[rgb(245,246,249)] shadow-[0_0_0_1px_rgb(232,234,239)] hover:bg-[rgb(240,241,245)]'
              }`}
            >
              <span
                className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full sm:absolute sm:right-4 sm:top-4 ${
                  checked ? 'bg-[rgb(1,1,1)]' : 'border-[1.5px] border-[rgb(200,203,210)] bg-white'
                }`}
                aria-hidden="true"
              >
                <span className="tx-radio-dot h-2 w-2 rounded-full bg-white" />
              </span>
              {best && (
                <span className="absolute -top-[11px] left-5 hidden whitespace-nowrap rounded-full bg-[rgb(1,1,1)] px-2.5 py-[3px] text-[11px] font-medium text-white sm:inline-block">
                  {t.bestValue}
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-none">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[17px] font-medium leading-tight text-[rgb(1,1,1)]">{t.planName(p.days)}</span>
                  {best && <span className="rounded-full bg-[rgb(1,1,1)] px-2 py-[2px] text-[11px] font-medium text-white sm:hidden">{t.bestValue}</span>}
                </span>
                <span className="text-[13px] text-[rgb(124,124,124)]">{t.planUntil(formatDate(lang, from + p.days * DAY))}</span>
              </span>
              <span className="shrink-0 text-[18px] font-medium tabular-nums text-[rgb(1,1,1)] sm:mt-auto sm:text-[24px]">{formatPrice(lang, p.amount)}</span>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => void pay()}
        disabled={busy}
        className="tx-press tx-shine inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full bg-[rgb(1,1,1)] px-6 text-[16px] font-normal text-white hover:opacity-90 disabled:opacity-80"
      >
        {busy ? (
          <>
            <SpinnerIcon size={18} />
            {t.redirecting}
          </>
        ) : mode === 'reopen' ? (
          t.ctaReopen(plan.days, price)
        ) : (
          t.ctaExtend(plan.days, price)
        )}
      </button>

      {error ? (
        <p role="alert" className="m-0 text-center text-[14px] text-[rgb(200,40,40)]">
          {t.payError}
        </p>
      ) : (
        <p className="m-0 px-2 text-center text-[13px] leading-[1.5] text-[rgb(124,124,124)]">
          <span className="mr-1.5 inline-block align-[-2px]">
            <LockIcon size={14} />
          </span>
          {t.secure}
        </p>
      )}
    </div>
  )
}
