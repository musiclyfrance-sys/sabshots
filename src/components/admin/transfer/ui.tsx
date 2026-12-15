// Shared look of the delivery admin pages (same style as the rest of the admin).
import { useEffect, useState } from 'react'
import { effectiveStatus, type TransferSession } from '@/lib/transfer/config'
import { DEFAULT_SETTINGS, type ReviewLink, type TransferSettings } from '@/lib/transfer/settings'

export const box = 'rounded-[20px] border border-[rgb(236,238,242)] bg-white p-5 sm:p-6'
export const label = 'flex flex-col gap-1.5 text-[13px] font-medium text-[rgb(75,85,99)]'
export const input =
  'w-full rounded-[12px] border border-[rgb(222,225,231)] bg-white px-3 py-2.5 text-[15px] font-normal text-[rgb(17,17,19)] outline-none focus:border-[rgb(17,17,19)]'
export const btnDark =
  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] bg-[rgb(17,17,19)] px-4 text-[14px] font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-40'
export const btnGreen =
  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] bg-[rgb(37,211,102)] px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40'
export const btnLight =
  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] border border-[rgb(222,225,231)] bg-white px-4 text-[14px] font-medium text-[rgb(17,17,19)] transition-colors hover:bg-[rgb(244,245,248)] disabled:opacity-40'
export const btnDanger =
  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] border border-[rgb(254,202,202)] bg-white px-4 text-[14px] font-medium text-[rgb(185,28,28)] transition-colors hover:bg-[rgb(254,242,242)] disabled:opacity-40'
export const btnDangerArmed =
  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] border border-transparent bg-[rgb(220,38,38)] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[rgb(185,28,28)] disabled:opacity-40'
export const h2 = 'm-0 text-[17px] font-bold tracking-[-0.01em] text-[rgb(17,17,19)]'
export const muted = 'm-0 text-[13px] leading-[1.55] text-[rgb(107,114,128)]'

export function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  }).format(ms)
}

export function formatDay(ms: number): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(ms)
}

export function StatusBadge({ session }: { session: TransferSession }) {
  const status = effectiveStatus(session)
  const styles: Record<string, [string, string]> = {
    draft: ['Brouillon', 'bg-[rgb(243,244,246)] text-[rgb(75,85,99)]'],
    active: [
      session.expires_at ? `En ligne jusqu'au ${formatDay(session.expires_at)}` : 'En ligne',
      'bg-[rgba(37,211,102,0.14)] text-[rgb(21,128,61)]',
    ],
    grace: [
      session.grace_until ? `Expirée, effacement le ${formatDay(session.grace_until)}` : 'Expirée',
      'bg-[rgb(255,247,237)] text-[rgb(194,65,12)]',
    ],
    deleted: ['Effacée', 'bg-[rgb(254,242,242)] text-[rgb(185,28,28)]'],
  }
  const [text, cls] = styles[status]
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${cls}`}>{text}</span>
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: init?.body && typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : undefined,
  })
  if (res.status === 401) {
    window.location.replace(`${window.location.origin}/admin/login`)
    throw new Error('Session expirée')
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(data.error ?? `Erreur ${res.status}`)
  return data
}

// Settings of the delivery tool (review links, standard letters...), with the
// defaults while they load.
export function useTransferSettings(): TransferSettings {
  const [settings, setSettings] = useState<TransferSettings>(DEFAULT_SETTINGS)
  useEffect(() => {
    api<TransferSettings>('/api/admin/transfer-settings')
      .then(setSettings)
      .catch(() => {})
  }, [])
  return settings
}

// Button for heavy actions, without the browser's pop-up: the first click
// turns it red with the confirmation text, a second click within 4 seconds
// does it.
export function ConfirmButton({
  children,
  confirm,
  onConfirm,
  disabled,
  className = '',
  tone = 'danger',
}: {
  children: React.ReactNode
  confirm: string
  onConfirm: () => void
  disabled?: boolean
  className?: string
  tone?: 'danger' | 'go' // go: a normal action that only needs a second look
}) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = window.setTimeout(() => setArmed(false), 4000)
    return () => window.clearTimeout(t)
  }, [armed])
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (!armed) return setArmed(true)
        setArmed(false)
        onConfirm()
      }}
      className={`${armed ? (tone === 'go' ? btnDark : btnDangerArmed) : tone === 'go' ? btnGreen : btnDanger} ${className}`}
    >
      {armed ? confirm : children}
    </button>
  )
}

// A new delivery has no name until Yassir types it.
export function displayName(name: string): string {
  return name.trim() || 'Sans nom'
}

export function sourceLabel(links: ReviewLink[], id: string): string {
  return links.find((l) => l.id === id)?.label ?? id
}

// Options of the "the client booked on" select. An old value that no longer
// matches a link stays selectable, and the client then gets the Google link.
export function SourceOptions({ links, current }: { links: ReviewLink[]; current: string }) {
  const known = links.some((l) => l.id === current)
  return (
    <>
      {!known && current && <option value={current}>{current} (ancien, avis Google)</option>}
      {links.map((l) => (
        <option key={l.id} value={l.id}>
          {l.label}
          {l.url ? '' : ' (sans lien, avis Google)'}
        </option>
      ))}
    </>
  )
}
