'use client'

// Download button of the client gallery, with four looks:
// idle (black), busy (spinner), ready (black, gently pulsing, waits for a tap)
// and done (green with a check that pops in, shown for a few seconds).
import { CheckIcon, DownloadIcon, SpinnerIcon } from './icons'

export type ActionState = 'idle' | 'busy' | 'ready' | 'done'

interface Props {
  state: ActionState
  label: string
  onClick?: () => void
  href?: string
  size?: 'md' | 'lg'
  tone?: 'dark' | 'light'
  className?: string
}

const base = 'tx-press inline-flex shrink-0 items-center justify-center gap-2 rounded-full no-underline select-none disabled:cursor-default'
const sizes = { md: 'min-h-[44px] px-4 text-[14px] min-[400px]:px-5', lg: 'min-h-[48px] px-6 text-[15px]' }

function look(state: ActionState, tone: 'dark' | 'light'): string {
  if (state === 'done') return 'tx-pop bg-[rgb(220,246,229)] text-[rgb(20,120,60)]'
  if (state === 'busy') return 'border border-[rgb(225,227,232)] bg-white text-[rgb(80,80,80)]'
  const solid = tone === 'dark' ? 'bg-[rgb(1,1,1)] text-white hover:opacity-85' : 'bg-white text-[rgb(1,1,1)] hover:opacity-90'
  return state === 'ready' ? `${solid} tx-pulse` : solid
}

export default function ActionButton({ state, label, onClick, href, size = 'md', tone = 'dark', className = '' }: Props) {
  // The green class is added each time the button turns green, which replays
  // the pop animation.
  // On narrow phones the label alone keeps the row on one line, whatever the state.
  const narrowHidden = size === 'md' ? 'hidden min-[400px]:block' : 'block'
  const icon =
    state === 'done' ? (
      <span className={`tx-check-in ${narrowHidden}`}>
        <CheckIcon size={17} />
      </span>
    ) : state === 'busy' ? (
      <SpinnerIcon size={16} />
    ) : (
      <span className={narrowHidden}>
        <DownloadIcon size={16} />
      </span>
    )
  const cls = `${base} ${sizes[size]} ${look(state, tone)} ${className}`
  if (href && state !== 'busy') {
    return (
      <a href={href} download className={cls} onClick={onClick} aria-live="polite">
        {icon}
        {label}
      </a>
    )
  }
  return (
    <button type="button" className={cls} onClick={onClick} disabled={state === 'busy'} aria-live="polite">
      {icon}
      {label}
    </button>
  )
}
