'use client'

// Small panel at the bottom right of every admin page while photos of a
// delivery are being sent from it: progress, time left and a link back to the
// delivery. It says when the photos are all sent, then goes away. Not shown on
// the page of that delivery, which has its own full progress bar. Its cross
// hides it until the next photos are added; the sending goes on.
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSyncExternalStore, type ReactNode } from 'react'
import { useNow } from '@/components/transfer/useNow'
import { displayName } from './ui'
import { dismiss, getLanes, getServerLanes, isActive, progressOf, subscribe, type Lane } from './uploadQueue'

// Minutes left, from the pace since the photos started going out. Its clock
// only ticks while it is shown.
export function TimeLeft({ lane, children }: { lane: Lane; children: (minutes: number) => ReactNode }) {
  const now = useNow(0)
  if (lane.runStart === null) return null
  const { total, sent } = progressOf(lane)
  const elapsed = (now - lane.runStart) / 1000
  const done = sent - lane.runBytes
  if (elapsed <= 5 || done <= total * 0.02) return null
  return children(Math.max(1, Math.round((((total - sent) / done) * elapsed) / 60)))
}

// Progress bar; it slides with a transform, and jumps when motion is reduced.
export function Bar({ fraction, className }: { fraction: number; className: string }) {
  return (
    <span className={`block w-full overflow-hidden rounded-full bg-[rgb(226,229,235)] ${className}`}>
      <span
        className="block h-full w-full rounded-full bg-[rgb(37,211,102)] transition-transform duration-300 motion-reduce:transition-none"
        style={{ transform: `translateX(${(Math.min(1, fraction) - 1) * 100}%)` }}
      />
    </span>
  )
}

function Row({ lane }: { lane: Lane }) {
  const total = lane.items.length
  const done = lane.items.filter((i) => i.status === 'done').length
  const failed = lane.items.filter((i) => i.status === 'error').length
  const waiting = lane.items.filter((i) => i.status === 'waiting').length
  const working = isActive(lane)
  const { fraction } = progressOf(lane)
  const name = `${displayName(lane.label)}${lane.order ? ', retouches' : ''}`

  return (
    <Link
      href={`/admin/transfer/${lane.code}`}
      className="flex min-h-[44px] flex-col gap-2 rounded-[12px] p-1 text-[rgb(17,17,19)] no-underline transition-colors hover:bg-[rgb(247,248,250)]"
    >
      <span className="flex items-baseline justify-between gap-3 text-[14px]">
        <span className="min-w-0 truncate font-semibold">{name}</span>
        <span className="shrink-0 tabular-nums text-[13px] text-[rgb(107,114,128)]">{working ? `${Math.round(fraction * 100)} %` : null}</span>
      </span>
      {working && <Bar fraction={fraction} className="h-1.5" />}
      <span className="text-[13px] leading-[1.5] text-[rgb(107,114,128)]">
        {working ? (
          <>
            {lane.runStart === null
              ? `${waiting} photo${waiting > 1 ? 's attendent leur' : ' attend son'} tour.`
              : done === 0
                ? total > 1
                  ? `Les ${total} photos sont en cours d'envoi.`
                  : "La photo est en cours d'envoi."
                : `${done} photo${done > 1 ? 's' : ''} sur ${total} déjà envoyée${done > 1 ? 's' : ''}.`}
            <TimeLeft lane={lane}>{(min) => ` Il reste environ ${min} min.`}</TimeLeft>
          </>
        ) : failed ? (
          `${failed} photo${failed > 1 ? 's' : ''} n'${failed > 1 ? 'ont' : 'a'} pas pu être envoyée${failed > 1 ? 's' : ''}. Ouvrez la livraison pour ${failed > 1 ? 'les' : 'la'} renvoyer.`
        ) : done > 1 ? (
          `Les ${done} photos sont envoyées.`
        ) : (
          'La photo est envoyée.'
        )}
      </span>
    </Link>
  )
}

export default function UploadIndicator() {
  const pathname = usePathname()
  const lanes = useSyncExternalStore(subscribe, getLanes, getServerLanes)
  const shown = [...lanes.values()].filter(
    (l) =>
      l.items.length > 0 &&
      !l.dismissed &&
      pathname !== `/admin/transfer/${l.code}` &&
      (isActive(l) || l.recent || l.items.some((i) => i.status === 'error'))
  )
  // Read aloud only when the state changes, not at every percent.
  const count = (status: string) => shown.reduce((n, l) => n + l.items.filter((i) => i.status === status).length, 0)
  const failed = count('error')
  const status = shown.some(isActive)
    ? 'Envoi des photos en cours.'
    : failed
      ? failed > 1
        ? "Des photos n'ont pas pu être envoyées."
        : "Une photo n'a pas pu être envoyée."
      : count('done') > 1
        ? 'Les photos sont envoyées.'
        : 'La photo est envoyée.'

  return (
    <>
      <span className="sr-only" aria-live="polite">
        {shown.length ? status : ''}
      </span>
      {shown.length > 0 && (
        <div className="fixed bottom-4 right-4 z-40 mb-[env(safe-area-inset-bottom)] flex w-[min(340px,calc(100vw-32px))] flex-col gap-2 rounded-[18px] border border-[rgb(236,238,242)] bg-white p-3 shadow-[0_12px_32px_rgba(17,17,19,0.12)]">
          <div className="-mr-2 -mt-2 flex items-center justify-between gap-2">
            <span className="px-1 text-[12px] font-semibold uppercase tracking-[0.04em] text-[rgb(107,114,128)]">Envoi des photos</span>
            <button
              type="button"
              onClick={() => dismiss(shown.map((l) => l.id))}
              aria-label="Fermer"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[rgb(107,114,128)] transition-colors hover:bg-[rgb(247,248,250)] hover:text-[rgb(17,17,19)]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          {shown.map((l) => (
            <Row key={l.id} lane={l} />
          ))}
        </div>
      )}
    </>
  )
}
