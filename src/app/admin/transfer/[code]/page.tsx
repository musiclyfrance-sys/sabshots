'use client'

// Admin: one delivery. Photos (upload, cover, selection, deletion with undo),
// personal letter, link and WhatsApp message, client details (saved as they
// are typed) and activity.
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import AdminHeader from '@/components/admin/AdminHeader'
import DatePicker from '@/components/admin/transfer/DatePicker'
import Uploader, { type UploadedPhoto } from '@/components/admin/transfer/Uploader'
import { forgetDelivery, forgetPhotos, laneActive, laneId, subscribe as subscribeUploads } from '@/components/admin/transfer/uploadQueue'
import {
  ConfirmButton,
  SourceOptions,
  StatusBadge,
  api,
  box,
  btnDark,
  btnGreen,
  btnLight,
  formatDateTime,
  formatDay,
  h2,
  input,
  label,
  muted,
  useTransferSettings,
} from '@/components/admin/transfer/ui'
import {
  LANG_LABELS,
  LANGS,
  SESSION_TYPE_LABELS,
  SESSION_TYPES,
  effectiveStatus,
  formatBytes,
  isLang,
  isPrepaidOrder,
  parseItems,
  retouchDueAt,
  type Lang,
  type TransferPhoto,
  type TransferSession,
} from '@/lib/transfer/config'
import type { PaymentRow, TransferEvent } from '@/lib/transfer/db'
import { letterFor, whatsappMessage, formatDate } from '@/lib/transfer/i18n'
import { MAIL_TEXTS } from '@/lib/transfer/i18n-mail'

interface Detail {
  session: TransferSession
  photos: TransferPhoto[]
  events: TransferEvent[]
  orders?: PaymentRow[]
  mail?: { enabled: boolean; notify: boolean }
}

type DeliverResult = { mail: 'sent' | 'no_email' | 'off' | 'failed'; order: PaymentRow | null; session: TransferSession | null }

const MAIL_NOTE: Record<DeliverResult['mail'], string> = {
  sent: 'Le client a reçu un e-mail.',
  no_email: "Le client n'a pas laissé d'e-mail : prévenez-le par WhatsApp.",
  off: 'Les e-mails ne sont pas encore activés : prévenez le client par WhatsApp.',
  failed: "L'e-mail n'est pas parti. Réessayez avec « Renvoyer l'e-mail », ou prévenez le client par WhatsApp.",
}

type InfoKey = 'client_name' | 'shoot_date' | 'session_type' | 'source' | 'lang' | 'note'

const UNDO_MS = 5000
const DEVICE: Record<string, string> = { ios: 'iPhone', android: 'Android', desktop: 'Ordinateur' }
const OFFER_LABELS: Record<string, string> = {
  retouch: 'retouches',
  vault: 'coffre-fort',
  tip: 'pourboire',
  souvenir: 'souvenirs',
  activities: 'activités',
  reopen: 'réouverture',
}

const euros = (cents: string | undefined) =>
  new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 }).format(Number(cents ?? 0) / 100)

function eventText(e: TransferEvent, count: number): string {
  const meta = e.meta ?? ''
  switch (e.type) {
    case 'open':
      return meta === 'expired' ? "A vu la page d'expiration" : 'A ouvert la galerie'
    case 'checkout': {
      // "extend:14", "retouch:12", "tip:1000" (older lines: just the days)
      const [kind, value] = meta.includes(':') ? meta.split(':') : ['extend', meta]
      if (kind === 'retouch') return `A ouvert le paiement de la retouche de ${value} photos`
      if (kind === 'tip') return `A ouvert le paiement d'un pourboire de ${euros(value)}`
      return `A ouvert le paiement pour ${value} jours de plus`
    }
    case 'retouch': {
      const [qty, cents] = meta.split('|')
      return `A payé ${euros(cents)} pour la retouche de ${qty} photos`
    }
    case 'retouch_orphan': {
      const [qty, cents] = meta.split('|')
      return `A payé ${euros(cents)} (retouche de ${qty} photos) alors que la galerie était fermée : à vérifier dans Stripe`
    }
    case 'retouch_delivered': {
      const [sent, qty] = meta.split('|')
      const n = `${sent} photo${Number(sent) > 1 ? 's' : ''}`
      // qty 0: retouching already paid elsewhere, no number was ordered here.
      return qty === '0' ? `Photos retouchées livrées : ${n}` : `Retouches livrées : ${n} sur ${qty}`
    }
    case 'tip':
      return `A laissé un pourboire de ${euros(meta)}`
    case 'extend': {
      const [days, cents] = meta.split('|')
      return `A payé ${euros(cents)} et prolongé sa galerie de ${days} jours`
    }
    case 'extend_orphan': {
      const [days, cents] = meta.split('|')
      return `A payé ${euros(cents)} (${days} jours) alors que la galerie était déjà effacée : à rembourser dans Stripe`
    }
    case 'save': {
      const n = Number(meta.startsWith('gallery:') ? meta.slice(8) : NaN)
      if (Number.isInteger(n)) return n > 1 ? `A enregistré ${n} photos dans son téléphone` : 'A enregistré une photo dans son téléphone'
      return `A enregistré la photo ${meta} dans son téléphone`.replace('  ', ' ')
    }
    case 'download':
      return count > 1 ? `A téléchargé ${count} photos une par une` : `A téléchargé la photo ${meta}`.trim()
    case 'zip': {
      if (meta.startsWith('sel:')) return `A téléchargé ${meta.slice(4)} photos choisies (ZIP)`
      const [part, parts] = meta.split('/')
      return parts === '1' || !parts ? 'A téléchargé toutes les photos (ZIP)' : `A téléchargé le ZIP ${part} sur ${parts}`
    }
    case 'review':
      return 'A cliqué sur le bouton pour laisser un avis'
    case 'offer':
      if (meta.startsWith('date-')) return `A regardé la prolongation de ${meta.slice(5)} jours`
      if (meta.startsWith('tip-')) return `A choisi un pourboire de ${euros(meta.slice(4))}`
      if (meta === 'retouch') return 'A ouvert le choix des photos à retoucher'
      return `A cliqué sur l'offre ${OFFER_LABELS[meta] ?? meta}`.trim()
    case 'lang':
      return `A choisi la langue ${isLang(e.meta) ? LANG_LABELS[e.meta] : meta}`.trim()
    case 'share':
      return 'A recommandé SabShots à un proche'
    default:
      return e.type
  }
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

const TrashIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12M9 7V5h6v2m-8 0l1 12h8l1-12" />
  </svg>
)

function infoBody(values: Record<string, string>): Record<string, unknown> {
  const body: Record<string, unknown> = { ...values }
  if ('lang' in body && !body.lang) body.lang = null
  if ('shoot_date' in body && !body.shoot_date) body.shoot_date = null
  if ('note' in body && !body.note) body.note = null
  return body
}

export default function TransferDetailPage() {
  const { code } = useParams<{ code: string }>()
  const router = useRouter()
  const settings = useTransferSettings()
  const [data, setData] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const [letter, setLetter] = useState<string | null>(null)
  const [msgLang, setMsgLang] = useState<Lang | null>(null)
  const [saving, setSaving] = useState('')
  const [copied, setCopied] = useState('')

  // Client details: what was typed, saved automatically a moment later.
  const [info, setInfo] = useState<Partial<Record<InfoKey, string>>>({})
  const [infoState, setInfoState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const pendingInfo = useRef(new Map<InfoKey, string>())
  const infoTimer = useRef<number | undefined>(undefined)

  // Photos: hidden until asked, selection mode, deletion with a few seconds to undo.
  const [photosOpen, setPhotosOpen] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState<Set<number>>(() => new Set())
  const lastPicked = useRef<number | null>(null)
  const [pending, setPending] = useState<number[]>([])
  const pendingDelete = useRef<{ idxs: number[]; timer: number } | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [orderNote, setOrderNote] = useState<Record<string, string>>({})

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

  // ---------- client details, saved as they are typed ----------

  const flushInfo = useCallback(async () => {
    window.clearTimeout(infoTimer.current)
    const queue = pendingInfo.current
    if (queue.size === 0) return
    const sent = Object.fromEntries(queue) as Record<string, string>
    queue.clear()
    setInfoState('saving')
    try {
      const res = await api<{ session: TransferSession }>(`/api/admin/transfer/${code}`, {
        method: 'PATCH',
        body: JSON.stringify(infoBody(sent)),
      })
      setData((d) => (d ? { ...d, session: res.session } : d))
      // Fields typed again during the save keep their newer value.
      setInfo((cur) => {
        const next = { ...cur }
        for (const k of Object.keys(sent) as InfoKey[]) if (!queue.has(k)) delete next[k]
        return next
      })
      setInfoState(queue.size > 0 ? 'saving' : 'saved')
    } catch (e) {
      for (const [k, v] of Object.entries(sent)) if (!queue.has(k as InfoKey)) queue.set(k as InfoKey, v)
      setError(e instanceof Error ? e.message : 'Erreur')
      setInfoState('idle')
    }
  }, [code])

  const editInfo = (key: InfoKey, value: string, delay = 700) => {
    setInfo((cur) => ({ ...cur, [key]: value }))
    pendingInfo.current.set(key, value)
    setInfoState('saving')
    window.clearTimeout(infoTimer.current)
    infoTimer.current = window.setTimeout(() => void flushInfo(), delay)
  }

  // ---------- photo deletion with undo ----------

  const sendDelete = useCallback(
    (idxs: number[], keepalive = false) => {
      forgetPhotos(code, idxs) // dropped again later, they are sent again
      return fetch(`/api/admin/transfer/${code}/photos/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idx: idxs }),
        keepalive,
      })
    },
    [code]
  )

  const commitDelete = useCallback(
    async (idxs: number[]) => {
      setData((d) =>
        d
          ? {
              ...d,
              photos: d.photos.filter((p) => !idxs.includes(p.idx)),
              session: d.session.cover_idx !== null && idxs.includes(d.session.cover_idx) ? { ...d.session, cover_idx: null } : d.session,
            }
          : d
      )
      try {
        const res = await sendDelete(idxs)
        if (!res.ok) throw new Error()
      } catch {
        setError('La suppression des photos a échoué. La page a été rechargée.')
        void load()
      }
    },
    [sendDelete, load]
  )

  const deletePhotos = (idxs: number[]) => {
    const previous = pendingDelete.current
    if (previous) {
      window.clearTimeout(previous.timer)
      void commitDelete(previous.idxs)
    }
    const timer = window.setTimeout(() => {
      pendingDelete.current = null
      setPending([])
      void commitDelete(idxs)
    }, UNDO_MS)
    pendingDelete.current = { idxs, timer }
    setPending(idxs)
  }

  const undoDelete = () => {
    const p = pendingDelete.current
    if (!p) return
    window.clearTimeout(p.timer)
    pendingDelete.current = null
    setPending([])
  }

  // Leaving the page: details and deletions still waiting are sent right away.
  useEffect(() => {
    const queue = pendingInfo.current
    const flushAll = () => {
      const p = pendingDelete.current
      if (p) {
        window.clearTimeout(p.timer)
        pendingDelete.current = null
        void sendDelete(p.idxs, true)
      }
      if (queue.size > 0) {
        const body = infoBody(Object.fromEntries(queue))
        queue.clear()
        void fetch(`/api/admin/transfer/${code}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          keepalive: true,
        })
      }
    }
    window.addEventListener('pagehide', flushAll)
    return () => {
      window.removeEventListener('pagehide', flushAll)
      flushAll()
    }
  }, [code, sendDelete])

  // ---------- derived values ----------

  const session = data?.session
  const status = session ? effectiveStatus(session) : 'draft'
  const deleted = status === 'deleted'
  const allPhotos = useMemo(() => (data?.photos ?? []).filter((p) => !pending.includes(p.idx)), [data?.photos, pending])
  // Session photos; retouched ones are shown with their order.
  const photos = useMemo(() => allPhotos.filter((p) => !p.order_id), [allPhotos])
  // What the server holds, photos waiting for their undo included: dropped
  // again meanwhile, they are not sent twice.
  const uploaded = useMemo(() => data?.photos ?? [], [data?.photos])
  const maxIdx = Math.max(0, ...(data?.photos ?? []).map((p) => p.idx))

  const field = (key: InfoKey) => info[key] ?? (session?.[key] == null ? '' : String(session[key]))
  const letterLang: Lang = session?.lang ?? 'en'
  const autoLetter = session ? letterFor(letterLang, session.session_type, session.client_name, settings.letters[letterLang]?.[session.session_type]) : ''
  const letterValue = letter ?? session?.letter ?? autoLetter
  const messageLang: Lang = msgLang ?? session?.lang ?? 'en'

  const url = typeof window === 'undefined' ? '' : `${window.location.origin}/transfer/${code}`
  const message =
    session && session.expires_at ? whatsappMessage(messageLang, session.client_name, url, formatDate(messageLang, session.expires_at)) : ''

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

  const eraseAll = async () => {
    forgetDelivery(code) // photos still waiting would be refused anyway
    setSaving('erase')
    await api(`/api/admin/transfer/${code}`, { method: 'DELETE' }).catch((e: Error) => setError(e.message))
    setSaving('')
    await load()
  }

  // Retouched photos of an order go to the client's gallery, with an e-mail.
  const deliver = async (orderId: string, again = false) => {
    setSaving(`deliver-${orderId}`)
    try {
      const res = await api<DeliverResult>(`/api/admin/transfer/${code}/order/${orderId}/${again ? 'mail' : 'deliver'}`, { method: 'POST' })
      setData((d) =>
        d
          ? {
              ...d,
              session: res.session ?? d.session,
              orders: d.orders?.map((o) => (o.id === orderId && res.order ? res.order : o)),
            }
          : d
      )
      const done = isPrepaidOrder(orderId) ? 'Livré. Prévenez le client par WhatsApp.' : `Livré. ${MAIL_NOTE[res.mail]}`
      setOrderNote((n) => ({ ...n, [orderId]: again ? (res.mail === 'sent' ? "L'e-mail a été renvoyé au client." : MAIL_NOTE[res.mail]) : done }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setSaving('')
    }
  }

  // Retouched photos the client already paid for elsewhere (GetYourGuide...):
  // the free order of this delivery, then the same drop zone as a paid order.
  const addPrepaid = async () => {
    setSaving('prepaid')
    try {
      const res = await api<{ order: PaymentRow }>(`/api/admin/transfer/${code}/prepaid`, { method: 'POST' })
      setData((d) => (d ? { ...d, orders: [...(d.orders ?? []).filter((o) => o.id !== res.order.id), res.order] } : d))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setSaving('')
    }
  }

  const removeDelivery = async () => {
    forgetDelivery(code)
    setSaving('remove')
    try {
      await api(`/api/admin/transfer/${code}?remove=1`, { method: 'DELETE' })
      router.push('/admin/transfer')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
      setSaving('')
    }
  }

  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(what)
    window.setTimeout(() => setCopied(''), 2000)
  }

  const onPhoto = useCallback((p: UploadedPhoto, order: string | null = null) => {
    setData((d) =>
      d
        ? {
            ...d,
            photos: [
              ...d.photos.filter((x) => x.idx !== p.idx),
              { idx: p.idx, name: p.name, size: p.size, src_size: p.srcSize, crc32: 0, width: p.width, height: p.height, order_id: order },
            ].sort(
              (a, b) => a.idx - b.idx
            ),
          }
        : d
    )
  }, [])

  // Selection: a click toggles a photo, Shift + click selects a whole range.
  const pick = (idx: number, range: boolean) => {
    // The anchor is read now: the state updater below runs after it changes.
    const anchor = lastPicked.current
    const from = anchor === null ? -1 : photos.findIndex((p) => p.idx === anchor)
    const to = photos.findIndex((p) => p.idx === idx)
    const span = range && from >= 0 && to >= 0 ? photos.slice(Math.min(from, to), Math.max(from, to) + 1).map((p) => p.idx) : null
    setPicked((cur) => {
      const next = new Set(cur)
      if (span) {
        const on = !cur.has(idx)
        for (const i of span) {
          if (on) next.add(i)
          else next.delete(i)
        }
      } else if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
    lastPicked.current = idx
  }

  const stopSelecting = () => {
    setSelecting(false)
    setPicked(new Set())
    lastPicked.current = null
  }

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

  const totalBytes = photos.reduce((s, p) => s + p.size, 0)
  // Orders paid on the page, and the retouching already paid elsewhere.
  const shopOrders = (data.orders ?? []).filter((o) => !isPrepaidOrder(o.id))
  const prepaid = data.orders?.find((o) => isPrepaidOrder(o.id) && o.status === 'paid')
  const waLink = `https://wa.me/?text=${encodeURIComponent(message)}`
  const coverIdx = session.cover_idx ?? photos[0]?.idx
  const allPicked = photos.length > 0 && picked.size === photos.length

  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-5 px-6 py-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/transfer" className="text-[14px] text-[rgb(107,114,128)] hover:text-[rgb(17,17,19)]">
            Toutes les livraisons
          </Link>
          <span className="text-[rgb(200,204,210)]">/</span>
          <h1 className="m-0 text-[24px] font-bold tracking-[-0.02em]">{session.client_name.trim() || 'Nouvelle livraison'}</h1>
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
                  {photos.length} photo{photos.length > 1 ? 's' : ''}, {formatBytes(totalBytes)}
                </span>
              </div>
              {deleted ? (
                <p className={muted}>Les photos de cette galerie ont été effacées.</p>
              ) : (
                <>
                  <Uploader code={code} existing={uploaded.filter((p) => !p.order_id)} maxIdx={maxIdx} label={field('client_name')} onPhoto={onPhoto} onFinished={() => void load()} />
                  {photos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (photosOpen) stopSelecting()
                        setPhotosOpen((o) => !o)
                      }}
                      aria-expanded={photosOpen}
                      className="flex min-h-[46px] items-center justify-between rounded-[12px] bg-[rgb(247,248,250)] px-4 text-[14px] font-medium text-[rgb(17,17,19)] transition-colors hover:bg-[rgb(240,241,244)]"
                    >
                      {photosOpen ? 'Masquer les photos' : 'Voir et gérer les photos'}
                      <Chevron open={photosOpen} />
                    </button>
                  )}
                  {photosOpen && photos.length > 0 && (
                    <div className="flex flex-col gap-3">
                      {selecting ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mr-auto text-[14px] font-medium tabular-nums text-[rgb(17,17,19)]">
                            {picked.size} photo{picked.size > 1 ? 's' : ''} sélectionnée{picked.size > 1 ? 's' : ''}
                          </span>
                          <button type="button" className={btnLight} onClick={() => setPicked(allPicked ? new Set() : new Set(photos.map((p) => p.idx)))}>
                            {allPicked ? 'Tout désélectionner' : 'Tout sélectionner'}
                          </button>
                          <button
                            type="button"
                            disabled={picked.size === 0}
                            onClick={() => {
                              deletePhotos([...picked])
                              stopSelecting()
                            }}
                            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] bg-[rgb(220,38,38)] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[rgb(185,28,28)] disabled:opacity-40"
                          >
                            <TrashIcon />
                            Supprimer{picked.size > 0 ? ` (${picked.size})` : ''}
                          </button>
                          <button type="button" className={btnDark} onClick={stopSelecting}>
                            Terminé
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className={`${muted} max-w-[520px]`}>
                            L&apos;étoile choisit la photo de couverture : elle colore la lettre et apparaît sur la carte « Voir les photos » du client. Par
                            défaut, c&apos;est la première.
                          </p>
                          <button type="button" className={btnLight} onClick={() => setSelecting(true)}>
                            Sélectionner
                          </button>
                        </div>
                      )}
                      {selecting && <p className={muted}>Cliquez sur les photos à supprimer. Maj + clic sélectionne toute une série d&apos;un coup.</p>}
                      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
                        {photos.map((p) => {
                          const isCover = coverIdx === p.idx
                          const isPicked = picked.has(p.idx)
                          return (
                            <li key={p.idx} className="relative overflow-hidden rounded-[10px] bg-[rgb(240,241,244)]">
                              {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
                              <img
                                src={`/api/t/${code}/p/${p.idx}/thumb`}
                                alt={p.name}
                                loading="lazy"
                                className={`aspect-square w-full object-cover transition-[opacity,transform] duration-150 ${isPicked ? 'scale-[0.94] opacity-80' : ''}`}
                              />
                              <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-1.5 text-[11px] text-white">{p.idx}</span>
                              {selecting ? (
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={isPicked}
                                  aria-label={`Sélectionner la photo ${p.idx}`}
                                  onClick={(e) => pick(p.idx, e.shiftKey)}
                                  className={`absolute inset-0 flex items-start justify-end rounded-[10px] p-1.5 ${isPicked ? 'ring-[3px] ring-inset ring-[rgb(220,38,38)]' : ''}`}
                                >
                                  <span
                                    className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors duration-150 ${
                                      isPicked ? 'border-[rgb(220,38,38)] bg-[rgb(220,38,38)] text-white' : 'border-white bg-black/20 text-transparent'
                                    }`}
                                    aria-hidden="true"
                                  >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                                    </svg>
                                  </span>
                                </button>
                              ) : (
                                <div className="absolute inset-x-0 bottom-0 flex justify-between p-1.5">
                                  <button
                                    type="button"
                                    title="Choisir comme photo de couverture"
                                    aria-label={`Choisir la photo ${p.idx} comme couverture`}
                                    aria-pressed={isCover}
                                    onClick={() => void patch({ cover_idx: p.idx }, 'cover')}
                                    className={`flex h-8 w-8 items-center justify-center rounded-full ${isCover ? 'bg-[rgb(37,211,102)] text-white' : 'bg-white/85 text-[rgb(17,17,19)] hover:bg-white'}`}
                                  >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill={isCover ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                      <path d="M11.48 3.5a.56.56 0 011.04 0l2.13 5.11 5.52.44c.5.04.7.66.32.99l-4.2 3.6 1.28 5.38a.56.56 0 01-.84.61L12 16.8l-4.73 2.83a.56.56 0 01-.84-.61l1.28-5.38-4.2-3.6a.56.56 0 01.32-.99l5.52-.44z" />
                                    </svg>
                                  </button>
                                  <button
                                    type="button"
                                    title="Supprimer"
                                    aria-label={`Supprimer la photo ${p.idx}`}
                                    onClick={() => deletePhotos([p.idx])}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[rgb(185,28,28)] hover:bg-white"
                                  >
                                    <TrashIcon />
                                  </button>
                                </div>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </section>

            {!deleted && (prepaid || status === 'draft' || status === 'active') && (
              <section className={`${box} flex flex-col gap-3`}>
                <h2 className={h2}>Photos retouchées</h2>
                {prepaid ? (
                  <RetouchDelivery
                    code={code}
                    order={prepaid}
                    photos={allPhotos.filter((p) => p.order_id === prepaid.id)}
                    uploaded={uploaded.filter((p) => p.order_id === prepaid.id)}
                    maxIdx={maxIdx}
                    clientName={field('client_name')}
                    lang={session.lang ?? 'en'}
                    mail={data.mail}
                    busy={saving === `deliver-${prepaid.id}`}
                    note={orderNote[prepaid.id]}
                    onPhoto={(p) => onPhoto(p, prepaid.id)}
                    onFinished={() => void load()}
                    onDelete={(idx) => deletePhotos([idx])}
                    onDeliver={(again) => void deliver(prepaid.id, again)}
                    disabled={status !== 'active' && status !== 'draft'}
                    canDeliver={status === 'active'}
                    expired={status === 'grace'}
                  />
                ) : (
                  <>
                    <p className={muted}>
                      Pour un client qui a déjà payé ses retouches, par exemple sur GetYourGuide. Il les reçoit gratuitement dans sa galerie, sous le titre « Vos
                      photos retouchées sont prêtes ».
                    </p>
                    <button type="button" className={`${btnLight} self-start`} disabled={saving === 'prepaid'} onClick={() => void addPrepaid()}>
                      {saving === 'prepaid' ? 'Un instant…' : 'Ajouter des photos retouchées'}
                    </button>
                  </>
                )}
              </section>
            )}

            <section className={`${box} flex flex-col gap-3`}>
              <h2 className={h2}>Lettre au client</h2>
              <p className={muted}>
                {session.letter
                  ? 'Lettre personnalisée : elle s’affiche telle quelle, quelle que soit la langue du téléphone.'
                  : `Lettre standard « ${SESSION_TYPE_LABELS[session.session_type]} » (modifiable dans les réglages) : elle s’affiche dans la langue du téléphone du client. Modifiez le texte ici pour personnaliser cette livraison seulement.`}{' '}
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
                    Revenir à la lettre standard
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
                  <button type="button" className={btnGreen} disabled={photos.length === 0 || saving === 'open'} onClick={() => void openAccess()}>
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
                    <textarea className={`${input} min-h-[230px] text-[14px] leading-[1.5]`} readOnly value={message} />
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
              <div className="mt-2 flex flex-col gap-2 border-t border-[rgb(242,243,246)] pt-4">
                {!deleted && (
                  <ConfirmButton confirm="Confirmer : effacer toutes les photos" disabled={saving === 'erase'} onConfirm={() => void eraseAll()}>
                    {saving === 'erase' ? 'Effacement…' : 'Effacer les photos maintenant'}
                  </ConfirmButton>
                )}
                <ConfirmButton confirm="Confirmer : supprimer la livraison" disabled={saving === 'remove'} onConfirm={() => void removeDelivery()}>
                  {saving === 'remove' ? 'Suppression…' : 'Supprimer la livraison'}
                </ConfirmButton>
                <p className={muted}>« Effacer » garde la livraison et son suivi. « Supprimer » la retire aussi de la liste.</p>
              </div>
            </section>

            <section className={`${box} flex flex-col gap-3`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className={h2}>Informations</h2>
                <span className="text-[12px] text-[rgb(140,146,156)]" aria-live="polite">
                  {infoState === 'saving' ? 'Enregistrement…' : infoState === 'saved' ? 'Enregistré' : 'Enregistrement automatique'}
                </span>
              </div>
              <label className={label}>
                Prénom du ou des clients
                <input
                  className={input}
                  maxLength={80}
                  placeholder="Emma et Lucas"
                  value={field('client_name')}
                  onChange={(e) => editInfo('client_name', e.target.value)}
                  onBlur={() => void flushInfo()}
                />
              </label>
              <div className={label}>
                Date de la séance
                <DatePicker value={field('shoot_date')} onChange={(v) => editInfo('shoot_date', v, 0)} />
              </div>
              <label className={label}>
                Type de séance
                <select className={input} value={field('session_type')} onChange={(e) => editInfo('session_type', e.target.value, 0)}>
                  {SESSION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {SESSION_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Le client a réservé sur
                <select className={input} value={field('source')} onChange={(e) => editInfo('source', e.target.value, 0)}>
                  <SourceOptions links={settings.reviewLinks} current={field('source')} />
                </select>
              </label>
              <label className={label}>
                Langue du client
                <select className={input} value={field('lang')} onChange={(e) => editInfo('lang', e.target.value, 0)}>
                  <option value="">Automatique (langue du téléphone)</option>
                  {LANGS.map((l) => (
                    <option key={l} value={l}>
                      {LANG_LABELS[l]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Note privée (jamais visible par le client)
                <textarea
                  className={`${input} min-h-[80px]`}
                  value={field('note')}
                  onChange={(e) => editInfo('note', e.target.value)}
                  onBlur={() => void flushInfo()}
                />
              </label>
              <p className={muted}>Créée le {formatDateTime(session.created_at)}.</p>
            </section>

            {shopOrders.length > 0 && (
              <section className={`${box} flex flex-col gap-3`}>
                <h2 className={h2}>Commandes</h2>
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {shopOrders.map((o) => {
                    const refunded = o.status === 'refunded'
                    const names =
                      o.kind === 'retouch'
                        ? parseItems(o.items).map((idx) => photos.find((p) => p.idx === idx)?.name ?? `photo ${idx}`)
                        : []
                    const what =
                      o.kind === 'retouch' ? `Retouche de ${o.qty} photos` : o.kind === 'tip' ? 'Pourboire' : `Prolongation de ${o.days} jours`
                    return (
                      <li key={o.id} className="flex flex-col gap-2 rounded-[12px] bg-[rgb(247,248,250)] p-3 text-[13px]">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className={`font-medium ${refunded ? 'text-[rgb(140,146,156)] line-through' : 'text-[rgb(17,17,19)]'}`}>{what}</span>
                          <span className="shrink-0 font-bold tabular-nums">{euros(String(o.amount))}</span>
                        </div>
                        <span className="text-[12px] text-[rgb(140,146,156)]">
                          {o.paid_at ? `Payé le ${formatDateTime(o.paid_at)}` : ''}
                          {refunded ? ', remboursé' : ''}
                        </span>
                        {o.email && <span className="break-all text-[12px] text-[rgb(75,85,99)]">E-mail du client : {o.email}</span>}
                        {names.length > 0 && (
                          <>
                            <p className="m-0 max-h-[120px] overflow-y-auto break-words text-[12px] leading-[1.6] text-[rgb(75,85,99)]">{names.join(', ')}</p>
                            <button
                              type="button"
                              onClick={() => void copy(names.join('\n'), o.id)}
                              className="min-h-[36px] self-start rounded-full border border-[rgb(225,227,232)] bg-white px-3 text-[12px] font-medium hover:bg-[rgb(244,245,248)]"
                            >
                              {copied === o.id ? 'Liste copiée' : 'Copier la liste des photos'}
                            </button>
                          </>
                        )}
                        {o.kind === 'retouch' && !refunded && o.paid_at && (
                          <RetouchDelivery
                            code={code}
                            order={o}
                            photos={allPhotos.filter((p) => p.order_id === o.id)}
                            uploaded={uploaded.filter((p) => p.order_id === o.id)}
                            maxIdx={maxIdx}
                            clientName={field('client_name')}
                            lang={session.lang ?? 'en'}
                            mail={data.mail}
                            busy={saving === `deliver-${o.id}`}
                            note={orderNote[o.id]}
                            onPhoto={(p) => onPhoto(p, o.id)}
                            onFinished={() => void load()}
                            onDelete={(idx) => deletePhotos([idx])}
                            onDeliver={(again) => void deliver(o.id, again)}
                            disabled={deleted || status !== 'active'}
                            canDeliver={status === 'active'}
                            expired={status === 'grace'}
                          />
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            <section className={`${box} flex flex-col gap-3`}>
              <h2 className={h2}>Suivi</h2>
              <div className="grid grid-cols-2 gap-2 text-center">
                {(
                  [
                    [counts.open, 'ouverture', 'ouvertures'],
                    [counts.save, 'téléchargement', 'téléchargements'],
                    [counts.review, 'clic sur l’avis', 'clics sur l’avis'],
                    [counts.offer, 'clic sur une offre', 'clics sur les offres'],
                  ] as const
                ).map(([n, one, many]) => (
                  <div key={one} className="rounded-[12px] bg-[rgb(247,248,250)] px-2 py-3">
                    <div className="text-[20px] font-bold tabular-nums">{n}</div>
                    <div className="text-[12px] text-[rgb(107,114,128)]">{n > 1 ? many : one}</div>
                  </div>
                ))}
              </div>
              {timeline.length === 0 ? (
                <p className={muted}>Le client n&apos;a pas encore ouvert sa galerie.</p>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setHistoryOpen((o) => !o)}
                    aria-expanded={historyOpen}
                    className="flex min-h-[44px] items-center justify-between rounded-[12px] px-1 text-[14px] font-medium text-[rgb(17,17,19)] hover:text-[rgb(75,85,99)]"
                  >
                    Historique ({timeline.length})
                    <Chevron open={historyOpen} />
                  </button>
                  {historyOpen && (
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
                </>
              )}
            </section>
          </div>
        </div>
      </main>

      {pending.length > 0 && (
        <div
          role="status"
          className="adm-toast fixed bottom-6 left-1/2 z-50 flex items-center gap-4 rounded-full bg-[rgb(17,17,19)] py-2 pl-5 pr-2 text-[14px] text-white shadow-[0_12px_32px_-8px_rgba(0,0,0,0.4)]"
        >
          <span className="whitespace-nowrap">
            {pending.length > 1 ? `${pending.length} photos supprimées` : `Photo ${pending[0]} supprimée`}
          </span>
          <button type="button" onClick={undoDelete} className="min-h-[36px] rounded-full bg-white/15 px-4 font-semibold transition-colors hover:bg-white/25">
            Annuler
          </button>
        </div>
      )}
    </>
  )
}

// One retouching order: the retouched photos dropped here stay hidden until
// "Deliver", which adds them to the client's gallery and sends the e-mail.
function RetouchDelivery(props: {
  code: string
  order: PaymentRow
  photos: TransferPhoto[]
  uploaded: TransferPhoto[] // the same, photos waiting for their undo included
  maxIdx: number
  clientName: string
  lang: Lang
  mail?: { enabled: boolean; notify: boolean }
  busy: boolean
  note?: string
  disabled: boolean // no more photos can be added
  canDeliver: boolean // the link is online
  expired: boolean // the link expired, the photos are still kept
  onPhoto: (p: UploadedPhoto) => void
  onFinished: () => void
  onDelete: (idx: number) => void
  onDeliver: (again: boolean) => void
}) {
  const { code, order, photos } = props
  // Retouching already paid elsewhere: no number ordered, no due date, no e-mail.
  const prepaid = isPrepaidOrder(order.id)
  const delivered = order.delivered_at !== null
  const due = retouchDueAt(order.paid_at ?? 0)
  const [now] = useState(() => Date.now())
  const late = !prepaid && !delivered && now > due
  const short = photos.length < order.qty
  // Delivering while retouched photos are still on their way would mail the client too early.
  const uploading = useSyncExternalStore(subscribeUploads, () => laneActive(laneId(code, order.id)), () => false)
  const t = MAIL_TEXTS[isLang(order.lang) ? order.lang : props.lang]
  const pageUrl = typeof window === 'undefined' ? '' : `${window.location.origin}/transfer/${code}`
  const waText = `${t.hello(props.clientName.trim())} ${t.readyText(photos.length)} ${pageUrl}`

  return (
    <div className={`flex flex-col gap-3 ${prepaid ? '' : 'mt-1 border-t border-[rgb(232,234,238)] pt-3'}`}>
      {(!prepaid || photos.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`text-[13px] font-semibold ${late ? 'text-[rgb(185,28,28)]' : 'text-[rgb(17,17,19)]'}`}>
            {delivered
              ? `Livré le ${formatDateTime(order.delivered_at!)}`
              : prepaid
                ? 'Pas encore visibles par le client'
                : late
                  ? `En retard : à livrer au plus tard le ${formatDay(due)}`
                  : `À livrer au plus tard le ${formatDay(due)}`}
          </span>
          <span className="text-[12px] tabular-nums text-[rgb(107,114,128)]">
            {prepaid
              ? `${photos.length} photo${photos.length > 1 ? 's' : ''} retouchée${photos.length > 1 ? 's' : ''}`
              : `${photos.length} sur ${order.qty} photo${order.qty > 1 ? 's' : ''} retouchée${order.qty > 1 ? 's' : ''}`}
          </span>
        </div>
      )}

      {photos.length > 0 && (
        <ul className="m-0 grid list-none grid-cols-4 gap-1.5 p-0">
          {photos.map((p) => (
            <li key={p.idx} className="group relative aspect-square overflow-hidden rounded-[8px] bg-[rgb(232,234,240)]">
              {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
              <img src={`/api/t/${code}/p/${p.idx}/thumb`} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
              {!props.disabled && (
                <button
                  type="button"
                  onClick={() => props.onDelete(p.idx)}
                  aria-label={`Supprimer ${p.name}`}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[rgb(185,28,28)] shadow-[0_2px_6px_rgba(0,0,0,0.15)] before:absolute before:-inset-[10px] before:content-[''] [&_svg]:h-3 [&_svg]:w-3"
                >
                  <TrashIcon />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!props.disabled && (
        <Uploader
          code={code}
          existing={props.uploaded}
          maxIdx={props.maxIdx}
          order={order.id}
          label={props.clientName}
          compact
          title="Glissez ici les photos retouchées"
          hint={
            delivered
              ? `${prepaid ? 'Déjà livrées' : 'Commande déjà livrée'} : une photo ajoutée ici apparaît tout de suite chez le client.`
              : "Elles restent cachées au client jusqu'à ce que vous cliquiez sur « Livrer au client »."
          }
          onPhoto={props.onPhoto}
          onFinished={props.onFinished}
        />
      )}

      {!delivered && props.expired && (
        <p className="m-0 text-[12px] text-[rgb(75,85,99)]">
          Le lien a expiré. Rouvrez-le avec « Rouvrir gratuitement pour 7 jours » pour ajouter ou livrer ces photos.
        </p>
      )}
      {!delivered && !props.disabled && !props.canDeliver && photos.length > 0 && (
        <p className="m-0 text-[12px] text-[rgb(75,85,99)]">Vous pourrez les livrer au client dès que le lien sera en ligne.</p>
      )}
      {!delivered && photos.length > 0 && !props.disabled && props.canDeliver &&
        (short ? (
          <ConfirmButton
            confirm={`Livrer quand même ${photos.length} photo${photos.length > 1 ? 's' : ''} sur ${order.qty}`}
            disabled={props.busy || uploading}
            tone="go"
            className="self-start"
            onConfirm={() => props.onDeliver(false)}
          >
            {props.busy ? 'Livraison…' : 'Livrer au client'}
          </ConfirmButton>
        ) : (
          <button type="button" className={`${btnGreen} self-start`} disabled={props.busy || uploading} onClick={() => props.onDeliver(false)}>
            {props.busy ? 'Livraison…' : 'Livrer au client'}
          </button>
        ))}
      {!delivered && photos.length > 0 && !props.disabled && props.canDeliver && uploading && (
        <p className="m-0 text-[12px] text-[rgb(75,85,99)]">Vous pourrez livrer dès que toutes les photos retouchées seront envoyées.</p>
      )}

      {delivered && !prepaid && (
        <span className="text-[12px] text-[rgb(75,85,99)]">
          {order.ready_mailed_at
            ? `E-mail « photos prêtes » envoyé le ${formatDateTime(order.ready_mailed_at)}.`
            : !order.email
              ? "Le client n'a pas laissé d'e-mail."
              : props.mail?.enabled
                ? "L'e-mail « photos prêtes » n'est pas encore parti."
                : 'Les e-mails ne sont pas encore activés.'}
        </span>
      )}
      {props.note && <p className="m-0 text-[12px] font-medium text-[rgb(17,17,19)]">{props.note}</p>}

      {delivered && (
        <div className="flex flex-wrap gap-2">
          {props.mail?.enabled && order.email && !props.disabled && (
            <button type="button" className={btnLight} disabled={props.busy} onClick={() => props.onDeliver(true)}>
              {props.busy ? 'Envoi…' : "Renvoyer l'e-mail"}
            </button>
          )}
          <a href={`https://wa.me/?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className={btnLight}>
            Prévenir par WhatsApp
          </a>
        </div>
      )}
    </div>
  )
}
