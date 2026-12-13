'use client'

// Yassir's letter, folded in a small envelope under the title. One tap opens
// the flap and unfolds the letter in place; one more tap folds it back.
import { useId, useState } from 'react'
import type { Dict } from '@/lib/transfer/i18n'
import { signatureFont } from './fonts'
import { ChevronDownIcon } from './icons'

interface Props {
  dict: Dict
  text: string
  signature: string
  // A photo of the session, blurred behind frosted glass so the letter card
  // takes the colours of the client's own pictures.
  tint?: string
  onOpen?: () => void
}

export default function LetterEnvelope({ dict, text, signature, tint, onOpen }: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()

  const toggle = () => {
    if (!open) onOpen?.()
    setOpen(!open)
  }

  return (
    <div data-open={open} className="tx-letter-card group relative isolate w-full max-w-[560px] overflow-hidden rounded-[22px] text-left">
      {tint && (
        <span className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
          <img src={tint} alt="" className="tx-letter-tint h-full w-full object-cover" />
        </span>
      )}
      <span className="tx-letter-glass pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
        className="flex min-h-[64px] w-full items-center gap-3.5 rounded-[22px] px-4 py-2.5 text-left sm:px-5"
      >
        <Envelope />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px] font-medium text-[rgb(1,1,1)]">{dict.letterTitle}</span>
          <span className="text-[13px] text-[rgb(124,124,124)]">{open ? dict.letterClose : dict.letterOpen}</span>
        </span>
        <span className="text-[rgb(124,124,124)] transition-transform duration-300 group-data-[open=true]:rotate-180">
          <ChevronDownIcon size={18} />
        </span>
      </button>
      <div className="tx-collapse" data-open={open} id={id} inert={!open}>
        <div>
          <div className="tx-letter-paper px-5 pb-6 sm:px-7">
            <div className="mb-5 h-px bg-[rgba(16,24,40,0.08)]" />
            <p className="m-0 whitespace-pre-line text-[16px] leading-[1.75] text-[rgb(38,38,38)]">{text}</p>
            <p className={`${signatureFont.className} m-0 mt-3 text-[34px] leading-none text-[rgb(20,20,20)]`}>{signature}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Closed envelope in the line style of the site icons: one soft V and round
// corners. When it opens, the front flap folds away, the back flap rises and
// the letter slides out.
function Envelope() {
  const line = { stroke: 'rgb(1,1,1)', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <span className="tx-nudge block shrink-0" aria-hidden="true">
      <svg width="44" height="36" viewBox="0 0 44 36" fill="none" overflow="visible">
        <path className="tx-flap-back" d="M5.5 8.7L19.6-1.4Q22-3.1 24.4-1.4L38.5 8.7" {...line} />
        <g className="tx-peek">
          <rect x="11.5" y="12" width="21" height="17" rx="2.5" fill="white" {...line} />
          <path d="M15 14.5h14" {...line} strokeWidth="1.3" opacity="0.35" />
        </g>
        <rect x="3" y="8" width="38" height="26" rx="5.5" fill="white" {...line} />
        <path className="tx-flap-front" d="M5.5 9.5L19.6 19.6Q22 21.3 24.4 19.6L38.5 9.5" {...line} />
      </svg>
    </span>
  )
}
