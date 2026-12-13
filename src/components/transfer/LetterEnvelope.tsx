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
  onOpen?: () => void
}

export default function LetterEnvelope({ dict, text, signature, onOpen }: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()

  const toggle = () => {
    if (!open) onOpen?.()
    setOpen(!open)
  }

  return (
    <div
      data-open={open}
      className="group w-full max-w-[560px] rounded-[22px] border border-[rgb(226,229,235)] bg-white/70 text-left transition-colors duration-300 data-[open=true]:bg-white"
    >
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
            <div className="mb-5 h-px bg-[rgb(236,238,242)]" />
            <p className="m-0 whitespace-pre-line text-[16px] leading-[1.75] text-[rgb(38,38,38)]">{text}</p>
            <p className={`${signatureFont.className} m-0 mt-3 text-[34px] leading-none text-[rgb(20,20,20)]`}>{signature}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Small envelope in the same black line style as the site icons: the flap
// flips up and the letter slides out when it opens.
function Envelope() {
  const line = { stroke: 'rgb(1,1,1)', strokeWidth: 1.4, strokeLinejoin: 'round' as const }
  return (
    <span className="tx-nudge block shrink-0" aria-hidden="true">
      <svg width="44" height="36" viewBox="0 0 44 36" fill="none" overflow="visible">
        <rect x="2" y="9" width="40" height="25" rx="3" fill="white" {...line} />
        <path className="tx-flap" d="M5 9h34a3 3 0 013 3v.4L22 24 2 12.4V12a3 3 0 013-3z" fill="white" {...line} />
        <g className="tx-peek">
          <rect x="8" y="11" width="28" height="19" rx="1.5" fill="white" {...line} />
          <path d="M12.5 16.5h15M12.5 20.5h19" stroke="rgb(1,1,1)" strokeWidth="1.2" strokeLinecap="round" opacity="0.35" />
        </g>
        <path d="M2 15l20 11 20-11v16a3 3 0 01-3 3H5a3 3 0 01-3-3V15z" fill="white" {...line} />
      </svg>
    </span>
  )
}
