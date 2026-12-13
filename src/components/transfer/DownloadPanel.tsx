'use client'

// "Download all photos" block, the main action of the client page. Like
// WeTransfer or Smash: one button, one ZIP with every photo, on every device.
// A second ZIP only appears past 3.5 GB, the limit of the classic ZIP format.
// The button turns green with a small pop when the download starts, stays
// green for a few seconds, then goes back to "Download"; the row keeps a check.
import { useEffect, useRef, useState } from 'react'
import { WhatsAppGlyph } from '@/components/icons'
import type { Dict } from '@/lib/transfer/i18n'
import ActionButton from './ActionButton'
import { haptic, sizeLabel, zipUrl } from './client'
import { CheckIcon, ClockIcon } from './icons'

const DONE_MS = 3000

interface Props {
  code: string
  zip: { count: number; bytes: number }[]
  dict: Dict
  lang: string
  whatsapp: string
  availableUntil?: string
  onAllDone: () => void
}

const rowClass =
  'flex items-center justify-between gap-2 rounded-[18px] bg-[rgb(245,246,249)] py-2.5 pl-3.5 pr-2.5 tabular-nums sm:gap-3 sm:pl-5'

export default function DownloadPanel({ code, zip, dict, lang, whatsapp, availableUntil, onAllDone }: Props) {
  const [green, setGreen] = useState<Set<number>>(() => new Set())
  const [saved, setSaved] = useState<Set<number>>(() => new Set())
  const savedRef = useRef(new Set<number>())
  const allDoneSent = useRef(false)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  useEffect(() => {
    const list = timers.current
    return () => list.forEach(clearTimeout)
  }, [])

  // Green for a few seconds, then back to "Download". Asks for a review once
  // every file has been downloaded.
  const markDone = (i: number) => {
    haptic()
    setGreen((prev) => new Set(prev).add(i))
    savedRef.current.add(i)
    setSaved(new Set(savedRef.current))
    if (savedRef.current.size >= zip.length && !allDoneSent.current) {
      allDoneSent.current = true
      setTimeout(onAllDone, 1200)
    }
    const old = timers.current.get(i)
    if (old) clearTimeout(old)
    timers.current.set(
      i,
      setTimeout(() => {
        setGreen((prev) => {
          const next = new Set(prev)
          next.delete(i)
          return next
        })
      }, DONE_MS)
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="m-0 text-[24px] font-medium leading-[1.25] text-[rgb(1,1,1)] sm:text-[28px]">{dict.downloadAll}</h2>

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {zip.map((part, i) => {
          const done = green.has(i)
          return (
            <li key={i} className={rowClass}>
              <RowLabel
                done={saved.has(i)}
                title={dict.zipPart(i + 1, zip.length)}
                detail={zip.length > 1 ? dict.zipDetail(part.count, sizeLabel(lang, part.bytes)) : undefined}
              />
              <ActionButton
                state={done ? 'done' : 'idle'}
                label={done ? dict.saved : dict.download}
                href={zipUrl(code, i + 1)}
                onClick={() => markDone(i)}
              />
            </li>
          )
        })}
      </ul>

      <div className="-mb-2 flex flex-wrap items-center justify-between gap-x-4">
        {availableUntil && (
          <span className="inline-flex items-center gap-1.5 py-1 text-[13px] text-[rgb(124,124,124)]">
            <ClockIcon size={14} />
            {availableUntil}
          </span>
        )}
        <a
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] text-[rgb(124,124,124)] no-underline hover:text-[rgb(1,1,1)]"
        >
          <WhatsAppGlyph size={14} />
          {dict.helpLink}
        </a>
      </div>
    </div>
  )
}

function RowLabel({ done, title, detail }: { done: boolean; title: string; detail?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
          done ? 'bg-[rgb(37,211,102)] text-white' : 'border border-[rgb(215,218,225)] text-transparent'
        }`}
        aria-hidden="true"
      >
        <CheckIcon size={12} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] leading-[1.3] text-[rgb(1,1,1)]">{title}</span>
        {detail && <span className="text-[13px] text-[rgb(124,124,124)]">{detail}</span>}
      </span>
    </span>
  )
}
