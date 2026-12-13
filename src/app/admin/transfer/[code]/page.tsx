'use client'

// Admin: one delivery. Photos (upload, cover, delete), personal letter,
// link and WhatsApp message, client details and activity.
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminHeader from '@/components/admin/AdminHeader'
import Uploader, { type UploadedPhoto } from '@/components/admin/transfer/Uploader'
import {
  SourceOptions,
  StatusBadge,
  api,
  box,
  btnDanger,
  btnDark,
  btnGreen,
  btnLight,
  formatDateTime,
  formatDay,
  h2,
  input,
  label,
  muted,
  useReviewSources,
} from '@/components/admin/transfer/ui'
import {
  LANG_LABELS,
  LANGS,
  SESSION_TYPE_LABELS,
  SESSION_TYPES,
  effectiveStatus,
  formatBytes,
  isLang,
  type Lang,
  type TransferPhoto,
  type TransferSession,
} from '@/lib/transfer/config'
import type { TransferEvent } from '@/lib/transfer/db'
import { letterFor, whatsappMessage, formatDate } from '@/lib/transfer/i18n'

interface Detail {
  session: TransferSession
  photos: TransferPhoto[]
  events: TransferEvent[]
}

const DEVICE: Record<string, string> = { ios: 'iPhone', android: 'Android', desktop: 'Ordinateur' }
const OFFER_LABELS: Record<string, string> = {
  retouch: 'retouches',
  vault: 'coffre-fort',
  tip: 'pourboire',
  souvenir: 'souvenirs',
  activities: 'activités',
  reopen: 'réouverture',
}

function eventText(e: TransferEvent, count: number): string {
  switch (e.type) {
    case 'open':
      return 'A ouvert la galerie'
    case 'save':
      return `A enregistré les photos ${e.meta ?? ''}`.trim()
    case 'download':
      return count > 1 ? `A téléchargé ${count} photos une par une` : `A téléchargé la photo ${e.meta ?? ''}`.trim()
    case 'zip':
      return `A téléchargé le fichier ZIP ${e.meta ?? ''}`.trim()
    case 'review':
      return 'A cliqué sur le bouton pour laisser un avis'
    case 'offer':
      return `A cliqué sur l'offre ${OFFER_LABELS[e.meta ?? ''] ?? e.meta ?? ''}`.trim()
    case 'lang':
      return `A choisi la langue ${isLang(e.meta) ? LANG_LABELS[e.meta] : (e.meta ?? '')}`.trim()
    default:
      return e.type
  }
}

export default function TransferDetailPage() {
  const { code } = useParams<{ code: string }>()
  const sources = useReviewSources()
  const [data, setData] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState<Record<string, string>>({})
  const [letter, setLetter] = useState<string | null>(null)
  const [msgLang, setMsgLang] = useState<Lang | null>(null)
  const [saving, setSaving] = useState('')
  const [copied, setCopied] = useState('')

  const load = useCallback(async () => {
    try {
      const d = await api<Detail>(`/api/admin/transfer/${code}`)
      setData(d)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
    }
  }, [code])

  useEffect(() => {
    let cancelled = false
    api<Detail>(`/api/admin/transfer/${code}`)
      .then((d) => !cancelled && setData(d))
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [code])

  const session = data?.session
  const status = session ? effectiveStatus(session) : 'draft'
  const deleted = status === 'deleted'

  // Form values: what was typed, otherwise what is saved.
  const field = (key: keyof TransferSession) => info[key] ?? (session?.[key] == null ? '' : String(session[key]))
  const autoLetter = session ? letterFor(session.lang ?? 'en', session.session_type, session.client_name) : ''
  const letterValue = letter ?? session?.letter ?? autoLetter
  const messageLang: Lang = msgLang ?? session?.lang ?? 'en'

  const url = typeof window === 'undefined' ? '' : `${window.location.origin}/transfer/${code}`
  const message =
    session && session.expires_at
      ? whatsappMessage(messageLang, session.client_name, url, formatDate(messageLang, session.expires_at))
      : ''

  const patch = async (body: Record<string, unknown>, what: string) => {
    setSaving(what)
    try {
      const res = await api<{ session: TransferSession }>(`/api/admin/transfer/${code}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      setData((d) => (d ? { ...d, session: res.session } : d))
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
      return false
    } finally {
      setSaving('')
    }
  }

  const openAccess = async () => {
    setSaving('open')
    try {
      const res = await api<{ session: TransferSession }>(`/api/admin/transfer/${code}/open`, { method: 'POST' })
      setData((d) => (d ? { ...d, session: res.session } : d))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setSaving('')
    }
  }

  const removePhoto = async (idx: number) => {
    if (!window.confirm(`Supprimer la photo ${idx} ? Elle sera effacée définitivement.`)) return
    await api(`/api/admin/transfer/${code}/photo/${idx}`, { method: 'DELETE' }).catch((e: Error) => setError(e.message))
    await load()
  }

  const eraseAll = async () => {
    if (!window.confirm('Effacer cette galerie et toutes ses photos maintenant ? Cette action est définitive.')) return
    setSaving('erase')
    await api(`/api/admin/transfer/${code}`, { method: 'DELETE' }).catch((e: Error) => setError(e.message))
    setSaving('')
    await load()
  }

  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(what)
    window.setTimeout(() => setCopied(''), 2000)
  }

  const onPhoto = useCallback((p: UploadedPhoto) => {
    setData((d) =>
      d
        ? {
            ...d,
            photos: [...d.photos.filter((x) => x.idx !== p.idx), { idx: p.idx, name: p.name, size: p.size, crc32: 0, width: p.width, height: p.height }].sort(
              (a, b) => a.idx - b.idx
            ),
          }
        : d
    )
  }, [])

  // Groups the per-photo downloads that follow each other into one line.
  const timeline = useMemo(() => {
    const out: { e: TransferEvent; count: number }[] = []
    for (const e of data?.events ?? []) {
      const last = out[out.length - 1]
      if (last && e.type === 'download' && last.e.type === 'download' && last.e.at - e.at < 10 * 60 * 1000) last.count += 1
      else out.push({ e, count: 1 })
    }
    return out
  }, [data?.events])

  const counts = useMemo(() => {
    const c = { open: 0, save: 0, review: 0, offer: 0 }
    for (const e of data?.events ?? []) {
      if (e.type === 'open') c.open += 1
      else if (e.type === 'save' || e.type === 'zip' || e.type === 'download') c.save += 1
      else if (e.type === 'review') c.review += 1
      else if (e.type === 'offer') c.offer += 1
    }
    return c
  }, [data?.events])

  if (!data || !session) {
    return (
      <>
        <AdminHeader />
        <main className="mx-auto max-w-[1120px] px-6 py-8">
          <p className={muted}>{error || 'Chargement…'}</p>
        </main>
      </>
    )
  }

  const totalBytes = data.photos.reduce((s, p) => s + p.size, 0)
  const waLink = `https://wa.me/${session.phone ?? ''}?text=${encodeURIComponent(message)}`

  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-5 px-6 py-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/transfer" className="text-[14px] text-[rgb(107,114,128)] hover:text-[rgb(17,17,19)]">
            Toutes les livraisons
          </Link>
          <span className="text-[rgb(200,204,210)]">/</span>
          <h1 className="m-0 text-[24px] font-bold tracking-[-0.02em]">{session.client_name}</h1>
          <StatusBadge session={session} />
          {!deleted && (
            <a href={`/transfer/${code}`} target="_blank" rel="noopener noreferrer" className={`${btnLight} ml-auto`}>
              Voir la page du client
            </a>
          )}
        </div>
        {error && <p className="m-0 text-[14px] text-[rgb(185,28,28)]">{error}</p>}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          {/* Left column */}
          <div className="flex min-w-0 flex-col gap-5">
            <section className={`${box} flex flex-col gap-4`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className={h2}>Photos</h2>
                <span className="text-[13px] tabular-nums text-[rgb(107,114,128)]">
                  {data.photos.length} photos, {formatBytes(totalBytes)}
                </span>
              </div>
              {deleted ? (
                <p className={muted}>Les photos de cette galerie ont été effacées.</p>
              ) : (
                <>
                  <Uploader code={code} existing={data.photos} onPhoto={onPhoto} onFinished={() => void load()} />
                  {data.photos.length > 0 && (
                    <>
                      <p className={muted}>L&apos;étoile choisit la photo de couverture. Par défaut, c&apos;est la première.</p>
                      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
                        {data.photos.map((p) => {
                          const isCover = (session.cover_idx ?? data.photos[0]?.idx) === p.idx
                          return (
                            <li key={p.idx} className="group relative overflow-hidden rounded-[10px] bg-[rgb(240,241,244)]">
                              {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
                              <img
                                src={`/api/t/${code}/p/${p.idx}/thumb`}
                                alt={p.name}
                                loading="lazy"
                                className="aspect-square w-full object-cover"
                              />
                              <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-1.5 text-[11px] text-white">{p.idx}</span>
                              <div className="absolute inset-x-0 bottom-0 flex justify-between p-1.5">
                                <button
                                  type="button"
                                  title="Photo de couverture"
                                  onClick={() => void patch({ cover_idx: p.idx }, 'cover')}
                                  className={`flex h-8 w-8 items-center justify-center rounded-full ${isCover ? 'bg-[rgb(37,211,102)] text-white' : 'bg-white/85 text-[rgb(17,17,19)]'}`}
                                >
                                  <svg width="15" height="15" viewBox="0 0 24 24" fill={isCover ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                    <path d="M11.48 3.5a.56.56 0 011.04 0l2.13 5.11 5.52.44c.5.04.7.66.32.99l-4.2 3.6 1.28 5.38a.56.56 0 01-.84.61L12 16.8l-4.73 2.83a.56.56 0 01-.84-.61l1.28-5.38-4.2-3.6a.56.56 0 01.32-.99l5.52-.44z" />
                                  </svg>
                                </button>
                                <button
                                  type="button"
                                  title="Supprimer"
                                  onClick={() => void removePhoto(p.idx)}
                                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[rgb(185,28,28)]"
                                >
                                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12M9 7V5h6v2m-8 0l1 12h8l1-12" />
                                  </svg>
                                </button>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </>
                  )}
                </>
              )}
            </section>

            <section className={`${box} flex flex-col gap-3`}>
              <h2 className={h2}>Lettre au client</h2>
              <p className={muted}>
                {session.letter
                  ? 'Lettre personnalisée : elle s’affiche telle quelle, quelle que soit la langue du téléphone.'
                  : `Lettre automatique pour une séance « ${SESSION_TYPE_LABELS[session.session_type]} » : elle s’affiche dans la langue du téléphone du client. Modifiez le texte pour la personnaliser.`}{' '}
                La signature manuscrite « Yassir » est ajoutée automatiquement sous la lettre.
              </p>
              <textarea
                className={`${input} min-h-[300px] leading-[1.6]`}
                value={letterValue}
                onChange={(e) => setLetter(e.target.value)}
                disabled={deleted}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnDark}
                  disabled={deleted || saving === 'letter' || letter === null}
                  onClick={async () => {
                    if (await patch({ letter: letterValue }, 'letter')) setLetter(null)
                  }}
                >
                  {saving === 'letter' ? 'Enregistrement…' : 'Enregistrer la lettre'}
                </button>
                {(session.letter || letter !== null) && (
                  <button
                    type="button"
                    className={btnLight}
                    disabled={deleted}
                    onClick={async () => {
                      if (await patch({ letter: null }, 'letter')) setLetter(null)
                    }}
                  >
                    Revenir à la lettre automatique
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Right column */}
          <div className="flex min-w-0 flex-col gap-5">
            <section className={`${box} flex flex-col gap-3`}>
              <h2 className={h2}>Envoi au client</h2>
              {status === 'draft' && (
                <>
                  <p className={muted}>
                    Quand toutes les photos sont envoyées, mettez le lien en ligne. Le client aura 7 jours pour télécharger ses photos.
                  </p>
                  <button type="button" className={btnGreen} disabled={data.photos.length === 0 || saving === 'open'} onClick={() => void openAccess()}>
                    {saving === 'open' ? 'Mise en ligne…' : 'Mettre le lien en ligne pour 7 jours'}
                  </button>
                </>
              )}
              {status === 'active' && (
                <>
                  <label className={label}>
                    Lien privé du client
                    <div className="flex gap-2">
                      <input className={`${input} text-[13px]`} readOnly value={url} onFocus={(e) => e.target.select()} />
                      <button type="button" className={btnLight} onClick={() => void copy(url, 'url')}>
                        {copied === 'url' ? 'Copié' : 'Copier'}
                      </button>
                    </div>
                  </label>
                  <label className={label}>
                    Message WhatsApp prêt à envoyer
                    <select className={input} value={messageLang} onChange={(e) => isLang(e.target.value) && setMsgLang(e.target.value)}>
                      {LANGS.map((l) => (
                        <option key={l} value={l}>
                          {LANG_LABELS[l]}
                        </option>
                      ))}
                    </select>
                    <textarea className={`${input} min-h-[170px] text-[14px] leading-[1.5]`} readOnly value={message} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={btnDark} onClick={() => void copy(message, 'msg')}>
                      {copied === 'msg' ? 'Message copié' : 'Copier le message'}
                    </button>
                    <a href={waLink} target="_blank" rel="noopener noreferrer" className={btnGreen}>
                      Ouvrir WhatsApp
                    </a>
                  </div>
                  <p className={muted}>
                    En ligne jusqu&apos;au {session.expires_at ? formatDay(session.expires_at) : ''}, puis effacement automatique le{' '}
                    {session.grace_until ? formatDay(session.grace_until) : ''}.
                  </p>
                  <button type="button" className={btnLight} disabled={saving === 'open'} onClick={() => void openAccess()}>
                    Prolonger de 7 jours à partir d&apos;aujourd&apos;hui
                  </button>
                </>
              )}
              {status === 'grace' && (
                <>
                  <p className={muted}>
                    Le lien a expiré. Les photos sont encore gardées jusqu&apos;au {session.grace_until ? formatDay(session.grace_until) : ''}, puis elles seront effacées.
                  </p>
                  <button type="button" className={btnGreen} disabled={saving === 'open'} onClick={() => void openAccess()}>
                    Rouvrir gratuitement pour 7 jours
                  </button>
                </>
              )}
              {deleted && <p className={muted}>Cette galerie a été effacée{session.deleted_at ? ` le ${formatDay(session.deleted_at)}` : ''}.</p>}
              {!deleted && (
                <button type="button" className={`${btnDanger} mt-2`} disabled={saving === 'erase'} onClick={() => void eraseAll()}>
                  {saving === 'erase' ? 'Effacement…' : 'Effacer la galerie maintenant'}
                </button>
              )}
            </section>

            <section className={`${box} flex flex-col gap-3`}>
              <h2 className={h2}>Suivi</h2>
              <div className="grid grid-cols-2 gap-2 text-center">
                {[
                  [counts.open, 'ouverture'],
                  [counts.save, 'téléchargement'],
                  [counts.review, 'clic avis'],
                  [counts.offer, 'clic offre'],
                ].map(([n, l]) => (
                  <div key={String(l)} className="rounded-[12px] bg-[rgb(247,248,250)] px-2 py-3">
                    <div className="text-[20px] font-bold tabular-nums">{n}</div>
                    <div className="text-[12px] text-[rgb(107,114,128)]">
                      {l}
                      {Number(n) > 1 ? 's' : ''}
                    </div>
                  </div>
                ))}
              </div>
              {timeline.length === 0 ? (
                <p className={muted}>Le client n&apos;a pas encore ouvert sa galerie.</p>
              ) : (
                <ul className="m-0 flex max-h-[320px] list-none flex-col gap-2 overflow-y-auto p-0">
                  {timeline.map(({ e, count }, i) => (
                    <li key={i} className="flex flex-col border-b border-[rgb(242,243,246)] pb-2 text-[13px] last:border-b-0">
                      <span className="text-[rgb(17,17,19)]">{eventText(e, count)}</span>
                      <span className="text-[12px] text-[rgb(140,146,156)]">
                        {formatDateTime(e.at)}
                        {e.device ? `, ${DEVICE[e.device] ?? e.device}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={`${box} flex flex-col gap-3`}>
              <h2 className={h2}>Informations</h2>
              <label className={label}>
                Prénom du ou des clients
                <input className={input} value={field('client_name')} onChange={(e) => setInfo({ ...info, client_name: e.target.value })} />
              </label>
              <label className={label}>
                Type de séance
                <select className={input} value={field('session_type')} onChange={(e) => setInfo({ ...info, session_type: e.target.value })}>
                  {SESSION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {SESSION_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Le client a réservé sur
                <select className={input} value={field('source')} onChange={(e) => setInfo({ ...info, source: e.target.value })}>
                  <SourceOptions links={sources} current={field('source')} />
                </select>
              </label>
              <label className={label}>
                Langue du client
                <select className={input} value={field('lang')} onChange={(e) => setInfo({ ...info, lang: e.target.value })}>
                  <option value="">Automatique (langue du téléphone)</option>
                  {LANGS.map((l) => (
                    <option key={l} value={l}>
                      {LANG_LABELS[l]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                WhatsApp du client
                <input className={input} inputMode="tel" value={field('phone')} onChange={(e) => setInfo({ ...info, phone: e.target.value })} />
              </label>
              <label className={label}>
                Date de la séance
                <input className={input} type="date" value={field('shoot_date')} onChange={(e) => setInfo({ ...info, shoot_date: e.target.value })} />
              </label>
              <label className={label}>
                Note privée (jamais visible par le client)
                <textarea className={`${input} min-h-[80px]`} value={field('note')} onChange={(e) => setInfo({ ...info, note: e.target.value })} />
              </label>
              <button
                type="button"
                className={btnDark}
                disabled={Object.keys(info).length === 0 || saving === 'info'}
                onClick={async () => {
                  const body: Record<string, unknown> = { ...info }
                  if ('lang' in body && !body.lang) body.lang = null
                  if (await patch(body, 'info')) setInfo({})
                }}
              >
                {saving === 'info' ? 'Enregistrement…' : 'Enregistrer les informations'}
              </button>
              <p className={muted}>Créée le {formatDateTime(session.created_at)}.</p>
            </section>
          </div>
        </div>
      </main>
    </>
  )
}
