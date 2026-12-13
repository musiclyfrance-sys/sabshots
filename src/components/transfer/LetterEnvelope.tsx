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
      className="group w-full max-w-[560px] rounded-[22px] border border-[rgb(234,228,216)] bg-[rgb(252,250,245)] text-left"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
        className="flex min-h-[68px] w-full items-center gap-4 rounded-[22px] px-4 py-3 text-left sm:px-5"
      >
        <Envelope />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px] font-medium text-[rgb(1,1,1)]">{dict.letterTitle}</span>
          <span className="text-[13px] text-[rgb(128,120,104)]">{open ? dict.letterClose : dict.letterOpen}</span>
        </span>
        <span className="text-[rgb(128,120,104)] transition-transform duration-300 group-data-[open=true]:rotate-180">
          <ChevronDownIcon size={18} />
        </span>
      </button>
      <div className="tx-collapse" data-open={open} id={id} inert={!open}>
        <div>
          <div className="tx-letter-paper px-5 pb-6 sm:px-7">
            <div className="mb-5 h-px bg-[rgb(234,228,216)]" />
            <p className="m-0 whitespace-pre-line text-[16px] leading-[1.75] text-[rgb(42,40,36)]">{text}</p>
            <p className={`${signatureFont.className} m-0 mt-3 text-[34px] leading-none text-[rgb(20,20,20)]`}>{signature}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Small envelope drawing: the flap flips up and the letter peeks out when open.
function Envelope() {
  return (
    <span className="tx-nudge block shrink-0" aria-hidden="true">
      <svg width="52" height="42" viewBox="0 0 52 42" fill="none" overflow="visible">
        <rect x="2" y="12" width="48" height="28" rx="3.5" fill="rgb(236,226,207)" />
        <g className="tx-peek">
          <rect x="9" y="9" width="34" height="24" rx="2" fill="white" stroke="rgb(226,216,198)" />
          <path d="M14 16h20M14 21h24M14 26h14" stroke="rgb(214,204,186)" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        <path d="M2 18l24 13 24-13v18.5a3.5 3.5 0 01-3.5 3.5h-41A3.5 3.5 0 012 36.5V18z" fill="rgb(244,236,221)" stroke="rgb(218,205,182)" />
        <g className="tx-flap">
          <path d="M5.5 12h41a3.5 3.5 0 013.5 3.5v.3L26 30.5 2 15.8v-.3A3.5 3.5 0 015.5 12z" fill="rgb(239,229,210)" stroke="rgb(218,205,182)" />
          <circle cx="26" cy="27" r="4.2" fill="rgb(158,62,48)" />
        </g>
      </svg>
    </span>
  )
}
