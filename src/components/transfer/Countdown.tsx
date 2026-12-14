'use client'

// Countdown of the expired page: days, hours, minutes and seconds before the
// photos are erased for good. Each digit rolls down when it changes, like a
// mechanical counter, and a thin bar empties over the grace period (it turns
// red on the last day). Screen readers get the time once per minute instead
// of every second.
import { useEffect, useRef, useState } from 'react'
import type { ExtendTexts, TimeUnit } from '@/lib/transfer/i18n-extend'
import { useNow } from './useNow'

interface Props {
  start: number // when the countdown window began (link expiry)
  until: number // permanent deletion
  serverNow: number
  t: ExtendTexts
  onDone?: () => void
}

const DAY = 86_400_000

export default function Countdown({ start, until, serverNow, t, onDone }: Props) {
  const now = useNow(serverNow)
  const left = Math.max(0, until - now)
  const total = Math.max(1, until - start)
  const done = useRef(false)

  useEffect(() => {
    if (left > 0 || done.current) return
    done.current = true
    onDone?.()
  }, [left, onDone])

  const s = Math.floor(left / 1000)
  const parts: [TimeUnit, number][] = [
    ['d', Math.floor(s / 86400)],
    ['h', Math.floor((s % 86400) / 3600)],
    ['m', Math.floor((s % 3600) / 60)],
    ['s', s % 60],
  ]
  const spoken = parts
    .slice(0, 3)
    .map(([u, n]) => `${n} ${t.unit(u, n)}`)
    .join(', ')
  const urgent = left < DAY

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <p className="m-0 text-[13px] font-medium uppercase tracking-[0.08em] text-[rgb(124,124,124)]">{t.countdownLabel}</p>
      <div className="flex items-start justify-center gap-1.5 min-[380px]:gap-2.5 sm:gap-4" aria-hidden="true">
        {parts.map(([unit, value], i) => (
          <div key={unit} className="flex items-start gap-1.5 min-[380px]:gap-2.5 sm:gap-4">
            {i > 0 && <span className="pt-[0.08em] text-[clamp(34px,10vw,60px)] font-light leading-none text-[rgb(200,203,210)]">:</span>}
            <div className="flex flex-col items-center gap-2">
              <span className="flex text-[clamp(40px,12vw,68px)] font-medium leading-none tracking-[-0.03em] text-[rgb(1,1,1)] tabular-nums">
                {String(value)
                  .padStart(2, '0')
                  .split('')
                  .map((digit, j) => (
                    <Digit key={j} value={digit} />
                  ))}
              </span>
              <span className="text-[11px] text-[rgb(140,140,140)] min-[380px]:text-[12px] sm:text-[13px]">{t.unit(unit, value)}</span>
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        {t.countdownLabel} {spoken}
      </span>
      <div className="h-[3px] w-full max-w-[360px] overflow-hidden rounded-full bg-[rgb(228,230,236)]" aria-hidden="true">
        <div
          className={`tx-bar h-full w-full rounded-full ${urgent ? 'bg-[rgb(255,59,48)]' : 'bg-[rgb(1,1,1)]'}`}
          style={{ transform: `scaleX(${Math.min(1, left / total)})` }}
        />
      </div>
    </div>
  )
}

// One digit. When it changes, the old one slides out downwards while the new
// one drops in from above, so the time visibly "runs down".
function Digit({ value }: { value: string }) {
  const [state, setState] = useState({ current: value, previous: null as string | null, turn: 0 })
  if (state.current !== value) setState({ current: value, previous: state.current, turn: state.turn + 1 })
  return (
    <span className="tx-digit">
      {state.previous !== null && (
        <span key={`out-${state.turn}`} className="tx-digit-out">
          {state.previous}
        </span>
      )}
      <span key={`in-${state.turn}`} className={state.turn > 0 ? 'tx-digit-in' : undefined}>
        {state.current}
      </span>
    </span>
  )
}
