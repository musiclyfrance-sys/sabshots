'use client'

// Admin: list of photo deliveries and creation of a new one.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import AdminHeader from '@/components/admin/AdminHeader'
import {
  LANG_LABELS,
  LANGS,
  SESSION_TYPE_LABELS,
  SESSION_TYPES,
  formatBytes,
  type SessionType,
  type Source,
} from '@/lib/transfer/config'
import type { SessionSummary } from '@/lib/transfer/db'
import {
  SourceOptions,
  StatusBadge,
  api,
  box,
  btnDark,
  btnLight,
  formatDateTime,
  h2,
  input,
  label,
  muted,
  sourceLabel,
  useReviewSources,
} from '@/components/admin/transfer/ui'

export default function TransferListPage() {
  const router = useRouter()
  const sources = useReviewSources()
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    client_name: '',
    session_type: 'couple' as SessionType,
    source: 'gyg-eiffel' as Source,
    lang: '',
    phone: '',
    shoot_date: new Date().toISOString().slice(0, 10),
  })

  useEffect(() => {
    api<SessionSummary[]>('/api/admin/transfer')
      .then(setSessions)
      .catch((e: Error) => setError(e.message))
  }, [])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { code } = await api<{ code: string }>('/api/admin/transfer', {
        method: 'POST',
        body: JSON.stringify({ ...form, lang: form.lang || null }),
      })
      router.push(`/admin/transfer/${code}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur')
      setBusy(false)
    }
  }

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
            <button type="button" className={btnDark} onClick={() => setCreating((v) => !v)}>
              Nouvelle livraison
            </button>
          </div>
        </div>

        {creating && (
          <form onSubmit={create} className={`${box} grid grid-cols-1 gap-4 sm:grid-cols-2`}>
            <h2 className={`${h2} sm:col-span-2`}>Nouvelle livraison</h2>
            <label className={label}>
              Prénom du ou des clients
              <input
                className={input}
                required
                maxLength={80}
                placeholder="Emma et Lucas"
                value={form.client_name}
                onChange={(e) => setForm({ ...form, client_name: e.target.value })}
              />
            </label>
            <label className={label}>
              Type de séance
              <select className={input} value={form.session_type} onChange={(e) => setForm({ ...form, session_type: e.target.value as SessionType })}>
                {SESSION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {SESSION_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              Le client a réservé sur
              <select className={input} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as Source })}>
                <SourceOptions links={sources} current={form.source} />
              </select>
            </label>
            <label className={label}>
              Langue du client
              <select className={input} value={form.lang} onChange={(e) => setForm({ ...form, lang: e.target.value })}>
                <option value="">Automatique (langue du téléphone)</option>
                {LANGS.map((l) => (
                  <option key={l} value={l}>
                    {LANG_LABELS[l]}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              WhatsApp du client (facultatif)
              <input
                className={input}
                inputMode="tel"
                placeholder="+1 555 123 4567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
            <label className={label}>
              Date de la séance
              <input className={input} type="date" value={form.shoot_date} onChange={(e) => setForm({ ...form, shoot_date: e.target.value })} />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className={btnDark} disabled={busy}>
                {busy ? 'Création…' : 'Créer et ajouter les photos'}
              </button>
              <button type="button" className={btnLight} onClick={() => setCreating(false)}>
                Annuler
              </button>
            </div>
          </form>
        )}

        {error && <p className="m-0 text-[14px] text-[rgb(185,28,28)]">{error}</p>}

        <div className={`${box} p-0 sm:p-0`}>
          {sessions === null ? (
            <p className={`${muted} p-6`}>Chargement…</p>
          ) : sessions.length === 0 ? (
            <p className={`${muted} p-6`}>Aucune livraison pour le moment. Cliquez sur « Nouvelle livraison » pour commencer.</p>
          ) : (
            <ul className="m-0 list-none p-0">
              {sessions.map((s) => (
                <li key={s.code} className="border-b border-[rgb(240,241,244)] last:border-b-0">
                  <Link
                    href={`/admin/transfer/${s.code}`}
                    className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 text-[rgb(17,17,19)] hover:bg-[rgb(250,250,252)] sm:px-6"
                  >
                    <div className="flex min-w-[200px] flex-1 flex-col">
                      <span className="text-[15px] font-semibold">{s.client_name}</span>
                      <span className="text-[13px] text-[rgb(107,114,128)]">
                        {SESSION_TYPE_LABELS[s.session_type]}, {sourceLabel(sources, s.source)}
                        {s.shoot_date && `, séance du ${new Date(`${s.shoot_date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`}
                      </span>
                    </div>
                    <span className="text-[13px] tabular-nums text-[rgb(75,85,99)]">
                      {s.photo_count} photos, {formatBytes(s.total_bytes)}
                    </span>
                    <span className="flex gap-3 text-[13px] text-[rgb(75,85,99)]">
                      <span title="Ouvertures">{s.opens} vue{s.opens > 1 ? 's' : ''}</span>
                      <span title="Téléchargements">{s.downloads} téléch.</span>
                      {s.reviews > 0 && <span title="Avis cliqué">Avis cliqué</span>}
                      {s.offers > 0 && <span title="Offres cliquées">{s.offers} offre{s.offers > 1 ? 's' : ''}</span>}
                    </span>
                    {s.last_open && <span className="text-[12px] text-[rgb(140,146,156)]">vu le {formatDateTime(s.last_open)}</span>}
                    <StatusBadge session={s} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  )
}
