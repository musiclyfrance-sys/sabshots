'use client'

// Small panel at the bottom right of every admin page while photos of a
// delivery are being sent from it: progress, time left and a link back to the
// delivery. It says when the photos are all sent, then goes away. Not shown on
// the page of that delivery, which has its own full progress bar. Its cross
// hides it until the next photos are added; the sending goes on.
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { useNow } from '@/components/transfer/useNow'
import { displayName } from './ui'
import { dismiss, getLanes, getServerLanes, subscribe, type Lane } from './uploadQueue'

const SHOW_DONE_MS = 8000

function Row({ lane, now }: { lane: Lane; now: number }) {
  const total = lane.items.length
  const done = lane.items.filter((i) => i.status === 'done').length
  const failed = lane.items.filter((i) => i.status === 'error').length
  const working = done + failed < total
  const bytes = lane.items.reduce((s, i) => s + i.file.size, 0)
  const fraction = bytes ? lane.items.reduce((s, i) => s + i.file.size * i.progress, 0) / bytes : 0
  const elapsed = (now - lane.startedAt) / 1000
  const eta = working && fraction > 0.02 && elapsed > 5 ? Math.max(1, Math.round((elapsed / fraction - elapsed) / 60)) : null
  const name = `${displayName(lane.label)}${lane.order ? ', retouches' : ''}`

  return (
    <Link
      href={`/admin/transfer/${lane.code}`}
      className="flex flex-col gap-2 rounded-[12px] p-1 text-[rgb(17,17,19)] no-underline transition-colors hover:bg-[rgb(247,248,250)]"
    >
      <span className="flex items-baseline justify-between gap-3 text-[14px]">
        <span className="min-w-0 truncate font-semibold">{name}</span>
        <span className="shrink-0 tabular-nums text-[13px] text-[rgb(107,114,128)]">{working ? `${Math.round(fraction * 100)} %` : null}</span>
      </span>
      {working && (
        <span className="block h-1.5 w-full overflow-hidden rounded-full bg-[rgb(226,229,235)]">
          <span className="block h-full rounded-full bg-[rgb(37,211,102)] transition-[width] duration-300" style={{ width: `${fraction * 100}%` }} />
        </span>
      )}
      <span className="text-[13px] leading-[1.5] text-[rgb(107,114,128)]">
        {working
          ? `${
              done === 0
                ? total > 1
                  ? `Les ${total} photos sont en cours d'envoi.`
                  : "La photo est en cours d'envoi."
                : `${done} photo${done > 1 ? 's' : ''} sur ${total} déjà envoyée${done > 1 ? 's' : ''}.`
            }${eta !== null ? ` Il reste environ ${eta} min.` : ''}`
          : failed
            ? `${failed} photo${failed > 1 ? 's' : ''} n'${failed > 1 ? 'ont' : 'a'} pas pu être envoyée${failed > 1 ? 's' : ''}. Ouvrez la livraison pour les renvoyer.`
            : done > 1
              ? `Les ${done} photos sont envoyées.`
              : 'La photo est envoyée.'}
      </span>
    </Link>
  )
}

export default function UploadIndicator() {
  const pathname = usePathname()
  const lanes = useSyncExternalStore(subscribe, getLanes, getServerLanes)
  const now = useNow(0)
  const shown = [...lanes.values()].filter((l) => {
    if (l.items.length === 0 || l.dismissed || pathname === `/admin/transfer/${l.code}`) return false
    const working = l.items.some((i) => i.status === 'waiting' || i.status === 'working')
    const failed = l.items.some((i) => i.status === 'error')
    return working || failed || (l.finishedAt !== null && now - l.finishedAt < SHOW_DONE_MS)
  })
  if (shown.length === 0) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] flex w-[min(340px,calc(100vw-32px))] flex-col gap-2 rounded-[18px] border border-[rgb(236,238,242)] bg-white p-3 shadow-[0_12px_32px_rgba(17,17,19,0.12)] mb-[env(safe-area-inset-bottom)]"
    >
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
        <Row key={l.id} lane={l} now={now} />
      ))}
    </div>
  )
}
