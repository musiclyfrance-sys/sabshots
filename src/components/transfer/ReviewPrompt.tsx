'use client'

// Small card that slides up from the bottom right after the photos are saved,
// the moment the client is happiest. Shown once per gallery and never blocks
// the page; the same review stays available further down the page.
import type { Dict } from '@/lib/transfer/i18n'
import type { ReviewPlatform } from '@/lib/transfer/settings'
import { ArrowUpRight, CloseIcon, StarIcon } from './icons'

interface Props {
  dict: Dict
  url: string
  platform: ReviewPlatform
  closing: boolean
  onReview: () => void
  onClose: () => void
  onClosed: () => void
}

export default function ReviewPrompt({ dict, url, platform, closing, onReview, onClose, onClosed }: Props) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-3"
      style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
    >
      <div
        role="dialog"
        aria-label={dict.doneTitle}
        className={`pointer-events-auto flex w-full max-w-[440px] flex-col gap-3 rounded-[24px] border border-[rgb(236,238,242)] bg-white p-5 shadow-[0_16px_48px_rgba(0,0,0,0.16)] ${
          closing ? 'tx-sheet-out' : 'tx-sheet-in'
        }`}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && closing) onClosed()
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex gap-0.5 pt-1 text-[rgb(1,1,1)]" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <StarIcon key={i} size={18} />
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.later}
            className="tx-press -mr-2 -mt-2 flex h-10 w-10 items-center justify-center rounded-full text-[rgb(110,110,110)] hover:bg-[rgb(244,245,248)]"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-[18px] font-medium leading-[1.3] text-[rgb(1,1,1)]">{dict.doneTitle}</p>
          <p className="m-0 text-[15px] leading-[1.5] text-[rgb(110,110,110)]">{dict.doneText}</p>
        </div>
        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onReview}
            className="tx-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[rgb(1,1,1)] px-5 text-center text-[15px] leading-tight text-white no-underline hover:opacity-85"
          >
            {dict.reviewButton[platform]}
            <ArrowUpRight size={15} />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="tx-press min-h-[48px] rounded-full px-5 text-[15px] text-[rgb(110,110,110)] hover:bg-[rgb(244,245,248)]"
          >
            {dict.later}
          </button>
        </div>
      </div>
    </div>
  )
}
