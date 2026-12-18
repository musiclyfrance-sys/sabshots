'use client'

// Admin: list of photo deliveries. "New delivery" opens the delivery page
// right away, ready for the photos; the details are filled in there.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import AdminHeader from '@/components/admin/AdminHeader'
import DatePicker, { formatIsoDay, todayIso } from '@/components/admin/transfer/DatePicker'
import { StatusBadge, api, box, btnDark, btnLight, displayName, formatDay, muted } from '@/components/admin/transfer/ui'
import { forgetDelivery, listen } from '@/components/admin/transfer/uploadQueue'
import type { SessionSummary } from '@/lib/transfer/db'

type Order = 'desc' | 'asc'

// Date used to sort and filter: the session date, otherwise the creation day.
function dayOf(s: SessionSummary): string {
  if (s.shoot_date) return s.shoot_date
  const d = new Date(s.created_at)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Trash icon; the first click asks for a second one, without a pop-up.
function DeleteDelivery({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = window.setTimeout(() => setArmed(false), 4000)
    return () => window.clearTimeout(t)
  }, [armed])
  if (armed) {
    return (
      <button
        type="button"
        onClick={onConfirm}
        className="mr-3 min-h-[36px] shrink-0 rounded-full bg-[rgb(220,38,38)] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[rgb(185,28,28)] sm:mr-4"
      >
        Supprimer
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={() => setArmed(true)}
      aria-label={`Supprimer la livraison ${name}`}
      title="Supprimer la livraison"
      className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[rgb(156,163,175)] transition-colors hover:bg-[rgb(254,242,242)] hover:text-[rgb(185,28,28)] sm:mr-3"
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 7h14M10 7V5h4v2m-7 0l1 12h8l1-12" />
      </svg>
    </button>
  )
}

export default function TransferListPage() {
  const router = useRouter()
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [order, setOrder] = useState<Order>('desc')
  const [day, setDay] = useState('')
  const [loadedAt, setLoadedAt] = useState(0) // to tell late retouching orders
  const removing = useRef(new Set<string>()) // deleted here: a list loaded meanwhile must not show them

  useEffect(() => {
    const load = () =>
      api<SessionSummary[]>('/api/admin/transfer')
        .then((list) => {
          setLoadedAt(Date.now())
          setSessions(list.filter((s) => !removing.current.has(s.code)))
        })
        .catch((e: Error) => setError(e.message))
    void load()
    // Photos sent in the background: the counts follow when a delivery is done.
    return listen((e) => {
      if (e.type === 'finished') void load()
    })
  }, [])

  // One click: the delivery is created with today's date and the session type
  // and platform of the previous delivery, then its page opens on the photos.
  const create = async () => {
    setBusy(true)
    setError('')
    const last = sessions?.[0]
    try {
      const { code } = await api<{ code: string }>('/api/admin/transfer', {
        method: 'POST',
        body: JSON.stringify({
          client_name: '',
          session_type: last?.session_type ?? 'couple',
          source: last?.source ?? 'gyg-eiffel',
          lang: null,
          shoot_date: todayIso(),
        }),
      })
      router.push(`/admin/transfer/${code}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur')
      setBusy(false)
    }
  }

  const remove = async (s: SessionSummary) => {
    forgetDelivery(s.code)
    removing.current.add(s.code)
    setSessions((list) => list?.filter((x) => x.code !== s.code) ?? list)
    try {
      await api(`/api/admin/transfer/${s.code}?remove=1`, { method: 'DELETE' })
    } catch (err) {
      removing.current.delete(s.code) // deleted for good otherwise: a late list never brings it back
      setError(err instanceof Error ? err.message : 'La suppression a échoué.')
      setSessions((list) => (list ? [...list, s].sort((a, b) => b.created_at - a.created_at) : list))
    }
  }

  const marked = useMemo(() => new Set((sessions ?? []).map(dayOf)), [sessions])
  const shown = useMemo(() => {
    const list = (sessions ?? []).filter((s) => !day || dayOf(s) === day)
    const sign = order === 'desc' ? -1 : 1
    return list.sort((a, b) => sign * (dayOf(a).localeCompare(dayOf(b)) || a.created_at - b.created_at))
  }, [sessions, day, order])

  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-5 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="m-0 text-[26px] font-bold tracking-[-0.02em]">Livraisons</h1>
            <p className={muted}>Chaque client reçoit un lien privé, valable 7 jours, puis ses photos sont effacées 7 jours plus tard.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/transfer/settings" className={btnLight}>
              Réglages
            </Link>
            <button type="button" className={btnDark} onClick={() => void create()} disabled={busy || sessions === null}>
              {busy ? 'Création…' : 'Nouvelle livraison'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Ordre des livraisons" className="inline-flex rounded-[12px] bg-[rgb(238,240,243)] p-1">
            {(
              [
                ['desc', 'Plus récentes'],
                ['asc', 'Plus anciennes'],
              ] as const
            ).map(([value, text]) => (
              <button
                key={value}
                type="button"
                aria-pressed={order === value}
                onClick={() => setOrder(value)}
                className={`min-h-[38px] rounded-[9px] px-3.5 text-[14px] font-medium transition-colors duration-150 ${
                  order === value ? 'bg-white text-[rgb(17,17,19)] shadow-[0_1px_2px_rgba(16,24,40,0.1)]' : 'text-[rgb(107,114,128)] hover:text-[rgb(17,17,19)]'
                }`}
              >
                {text}
              </button>
            ))}
          </div>
          <div className="w-full sm:ml-auto sm:w-[270px]">
            <DatePicker value={day} onChange={setDay} placeholder="Filtrer par date de séance" clearable marked={marked} align="right" />
          </div>
        </div>

        {error && <p className="m-0 text-[14px] text-[rgb(185,28,28)]">{error}</p>}

        <div className={`${box} p-0 sm:p-0`}>
          {sessions === null ? (
            <p className={`${muted} p-6`}>Chargement…</p>
          ) : shown.length === 0 ? (
            <p className={`${muted} p-6`}>
              {day
                ? `Aucune livraison pour une séance le ${formatIsoDay(day)}.`
                : 'Aucune livraison pour le moment. Cliquez sur « Nouvelle livraison » pour commencer.'}
            </p>
          ) : (
            <ul className="m-0 list-none p-0">
              {shown.map((s) => (
                <li key={s.code} className="flex items-center border-b border-[rgb(240,241,244)] last:border-b-0">
                  <Link
                    href={`/admin/transfer/${s.code}`}
                    className="flex min-w-0 flex-1 items-center gap-x-4 px-5 py-4 text-[rgb(17,17,19)] transition-colors hover:bg-[rgb(250,250,252)] sm:px-6"
                  >
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-semibold">{displayName(s.client_name)}</span>
                      <span className="text-[13px] text-[rgb(107,114,128)]">{s.shoot_date ? formatIsoDay(s.shoot_date) : 'Date de séance à renseigner'}</span>
                    </div>
                    <span className="hidden text-[13px] tabular-nums text-[rgb(75,85,99)] sm:inline">
                      {s.photo_count} photo{s.photo_count > 1 ? 's' : ''}
                    </span>
                    {s.retouch_qty > 0 && (
                      <span
                        className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums text-white ${
                          s.retouch_due !== null && s.retouch_due < loadedAt ? 'bg-[rgb(220,38,38)]' : 'bg-[rgb(17,17,19)]'
                        }`}
                      >
                        {s.retouch_qty} à retoucher
                        {s.retouch_due !== null && (s.retouch_due < loadedAt ? ', en retard' : `, pour le ${formatDay(s.retouch_due)}`)}
                      </span>
                    )}
                    {s.paid_cents > 0 && (
                      <span className="rounded-full bg-[rgb(236,253,243)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums text-[rgb(21,128,61)]">
                        +{new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 }).format(s.paid_cents / 100)}
                      </span>
                    )}
                    {s.downloads > 0 ? (
                      <span className="hidden text-[13px] text-[rgb(21,128,61)] md:inline">Téléchargées</span>
                    ) : s.opens > 0 ? (
                      <span className="hidden text-[13px] text-[rgb(75,85,99)] md:inline">Ouverte</span>
                    ) : null}
                    <StatusBadge session={s} />
                  </Link>
                  <DeleteDelivery name={displayName(s.client_name)} onConfirm={() => void remove(s)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  )
}
