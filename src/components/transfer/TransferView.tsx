'use client'

// Client delivery page. Short on purpose, so nothing important needs scrolling:
// title, the letter folded in an envelope, the download block, a card that
// opens the gallery as its own page, the review, the offers and a soft footer.
// Shown in the phone's language, with a selector to change it.
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  isLang,
  retouchDueAt,
  type Lang,
  type SessionStatus,
  type SessionType,
  type Source,
} from '@/lib/transfer/config'
import { DICTS, formatDate, letterBody, letterFor, SIGNATURE, type Dict } from '@/lib/transfer/i18n'
import { EXTEND_TEXTS } from '@/lib/transfer/i18n-extend'
import type { OfferId, ReviewPlatform } from '@/lib/transfer/settings'
import { WhatsAppGlyph } from '@/components/icons'
import { detectMode, photoUrl, track, type DeviceMode } from './client'
import DownloadPanel from './DownloadPanel'
import ExpiredView from './ExpiredView'
import AddOns from './AddOns'
import ExpirySection from './ExpirySection'
import PaidCelebration, { type PaidOrder } from './PaidCelebration'
import GalleryOverlay from './GalleryOverlay'
import LetterEnvelope from './LetterEnvelope'
import LangMenu from './LangMenu'
import Lightbox from './Lightbox'
import ReviewPrompt from './ReviewPrompt'
import RetouchedCard from './RetouchedCard'
import type { RetouchOrder } from '@/lib/transfer/db'
import { ArrowUpRight, ChevronRightIcon, ClockIcon, ShareIcon, SpinnerIcon, StarIcon } from './icons'

export interface ViewPhoto {
  idx: number
  w: number
  h: number
  size: number
  name: string
  r?: true // retouched photo, delivered after a paid retouching order
}

export interface TransferViewProps {
  code: string
  name: string
  sessionType: SessionType
  source: Source
  customLetter: string | null
  standardLetters: Partial<Record<Lang, string>> // letters chosen in the settings for this session type
  status: SessionStatus
  canView: boolean
  isAdminPreview: boolean
  expiresAt: number | null
  graceUntil: number | null
  coverIdx: number | null
  photos: ViewPhoto[]
  zip: { count: number; bytes: number }[]
  initialLang: Lang
  whatsapp: string
  reviewUrl: string
  reviewPlatform: ReviewPlatform
  offers: { id: OfferId; url: string; price: string }[]
  payEnabled: boolean // Stripe is set up: the client can buy more days
  veilIdx: number | null // cover photo shown blurred on the expired page
  photoCount: number
  serverNow: number // first frame of the countdowns
  paidReturn: boolean // back from the Stripe payment page
  paidOrder: PaidOrder | null // the order confirmed on the way back, if any
  maxPaidDays: number // longest extension already bought (only longer ones are offered)
  retouched: number[] // photos already ordered for retouching
  retouchOrders: RetouchOrder[] // paid retouching orders, delivered or not
  mailOn: boolean // e-mails are on: the page can promise one
  tipped: number // tips already given, in cents
  isAdmin: boolean
}

const LANG_KEY = 'sabshots-transfer-lang'
const SITE_URL = 'https://www.sabshots.com/'
const noop = () => () => {}

const card = 'rounded-[26px] border border-[rgb(236,238,242)] bg-white p-5 sm:p-8'
// The two blocks that matter most (download, gallery) sit above the rest.
const primaryCard =
  'rounded-[28px] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05),0_18px_44px_-18px_rgba(16,24,40,0.20)] ring-1 ring-[rgb(234,236,241)] sm:p-8'
const blackBtn =
  'tx-press inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[rgb(1,1,1)] px-6 text-[15px] font-light text-white no-underline hover:opacity-85'
const whiteBtn =
  'tx-press inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full border border-[rgb(225,227,232)] bg-white px-6 text-[15px] font-light text-[rgb(1,1,1)] no-underline hover:bg-[rgb(247,248,253)]'

type GalleryState = 'closed' | 'open' | 'closing'
type PromptState = 'hidden' | 'open' | 'closing'

export default function TransferView(props: TransferViewProps) {
  const { code, photos } = props

  // Language: choice made on this page, then the one saved on this phone, then
  // the phone's language (resolved on the server).
  const [chosenLang, setChosenLang] = useState<Lang | null>(null)
  const storedLang = useSyncExternalStore(
    noop,
    () => localStorage.getItem(LANG_KEY),
    () => null
  )
  const lang: Lang = chosenLang ?? (isLang(storedLang) ? storedLang : props.initialLang)
  const dict = DICTS[lang]
  const ext = EXTEND_TEXTS[lang]

  const detectedMode = useSyncExternalStore<DeviceMode>(noop, detectMode, () => 'zip')
  // Used by the gallery and the photo viewer: on phones, single photos go
  // straight to the photo library. "Download all" is always one ZIP.
  const mode = detectedMode

  const [gallery, setGallery] = useState<GalleryState>('closed')
  const [photoIndex, setPhotoIndex] = useState<number | null>(null)
  const [selected, setSelected] = useState<Set<number>>(() => new Set())
  const [prompt, setPrompt] = useState<PromptState>('hidden')
  const [celebrate, setCelebrate] = useState<PromptState>(props.paidReturn && props.canView && props.paidOrder ? 'open' : 'hidden')
  const [payPending, setPayPending] = useState<'checking' | 'slow' | null>(
    props.paidReturn && props.canView && !props.paidOrder ? 'checking' : null
  )
  const lastPhoto = useRef<number | null>(null)
  const reviewKey = `sabshots-review-${code}`

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (!props.canView || props.isAdminPreview) return
    const key = `sabshots-transfer-open-${code}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    track(code, 'open', undefined, props.initialLang)
  }, [code, props.canView, props.isAdminPreview, props.initialLang])

  // Back from Stripe while the payment is still being confirmed: the page asks
  // again a few times (each reload checks with Stripe), then explains calmly.
  useEffect(() => {
    if (!props.paidReturn || !props.canView || props.paidOrder) return
    const key = `sabshots-pay-retry-${code}`
    const tries = Number(sessionStorage.getItem(key) ?? 0)
    if (tries >= 3) {
      const id = setTimeout(() => setPayPending('slow'), 0)
      return () => clearTimeout(id)
    }
    sessionStorage.setItem(key, String(tries + 1))
    const id = setTimeout(() => window.location.reload(), 2500)
    return () => clearTimeout(id)
  }, [code, props.paidReturn, props.canView, props.paidOrder])

  // The gallery and the photo viewer get their own history entry, so the back
  // button (or the back swipe) closes them instead of leaving the page.
  useEffect(() => {
    const current = window.history.state as Record<string, unknown> | null
    if (current?.tx) {
      const rest = { ...current }
      delete rest.tx
      window.history.replaceState(rest, '')
    }
    const onPop = (e: PopStateEvent) => {
      const tx = (e.state as { tx?: string } | null)?.tx
      if (tx !== 'photo') {
        setPhotoIndex(null)
        const idx = lastPhoto.current
        if (idx !== null) {
          lastPhoto.current = null
          requestAnimationFrame(() => document.getElementById(`tx-card-${idx}`)?.scrollIntoView({ block: 'nearest' }))
        }
      }
      if (tx === 'gallery' || tx === 'photo') setGallery('open')
      else setGallery((g) => (g === 'open' ? 'closing' : g))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const historyTx = () => (window.history.state as { tx?: string } | null)?.tx

  // Escape closes the gallery on a computer (the photo viewer handles its own).
  useEffect(() => {
    if (gallery !== 'open' || photoIndex !== null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if ((window.history.state as { tx?: string } | null)?.tx === 'gallery') window.history.back()
      else setGallery('closing')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gallery, photoIndex])

  const openGallery = () => {
    window.history.pushState({ tx: 'gallery' }, '')
    setGallery('open')
  }
  const closeGallery = useCallback(() => {
    if (historyTx() === 'gallery') window.history.back()
    else setGallery('closing')
  }, [])
  const openPhoto = (index: number) => {
    window.history.pushState({ tx: 'photo' }, '')
    lastPhoto.current = photos[index].idx
    setPhotoIndex(index)
  }
  const showPhoto = useCallback(
    (index: number) => {
      lastPhoto.current = photos[index].idx
      setPhotoIndex(index)
    },
    [photos]
  )
  const closePhoto = useCallback(() => {
    if (historyTx() === 'photo') window.history.back()
    else setPhotoIndex(null)
  }, [])

  const toggleSelected = useCallback((idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }, [])
  const selectAll = useCallback(() => setSelected(new Set(photos.map((p) => p.idx))), [photos])
  const clearSelection = useCallback(() => setSelected(new Set()), [])

  // Review card right after a download, once per gallery.
  const askReview = useCallback(() => {
    if (!props.reviewUrl) return
    try {
      if (localStorage.getItem(reviewKey)) return
      localStorage.setItem(reviewKey, '1')
    } catch {
      // Private browsing: the card may show again on a later visit.
    }
    setTimeout(() => setPrompt('open'), 900)
  }, [props.reviewUrl, reviewKey])

  const onReviewClick = () => {
    track(code, 'review', props.source)
    try {
      localStorage.setItem(reviewKey, '1')
    } catch {
      // Nothing to remember in private browsing.
    }
  }

  const changeLang = (next: Lang) => {
    setChosenLang(next)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      // Private browsing: the choice only lasts for this visit.
    }
    track(code, 'lang', next, next)
  }

  const header = (
    <header className="mx-auto flex w-full max-w-[1100px] items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
      <a href={SITE_URL} target="_blank" rel="noopener" className="flex h-11 items-center" aria-label="SabShots">
        <Image src="/assets/logo-dark.svg" alt="SabShots" width={1500} height={293} style={{ width: 116, height: 'auto' }} priority />
      </a>
      <LangMenu lang={lang} label={dict.language} onChange={changeLang} />
    </header>
  )

  const contactUrl = `https://wa.me/${props.whatsapp}`
  const footer = <SoftFooter dict={dict} code={code} />

  // ---------- expired, photos still kept: countdown and paid reopening ----------
  if (!props.canView && props.status === 'grace' && props.payEnabled && props.expiresAt && props.graceUntil) {
    return (
      <ExpiredView
        code={code}
        lang={lang}
        dict={dict}
        t={ext}
        photoCount={props.photoCount}
        expiresAt={props.expiresAt}
        graceUntil={props.graceUntil}
        veilIdx={props.veilIdx}
        serverNow={props.serverNow}
        paidReturn={props.paidReturn}
        isAdmin={props.isAdmin}
        whatsapp={props.whatsapp}
        header={header}
        footer={footer}
      />
    )
  }

  // ---------- gallery not available (draft, deleted, or expired without payments) ----------
  if (!props.canView) {
    const reopen = props.offers.find((o) => o.id === 'reopen')
    let title = dict.draftTitle
    let text = dict.draftText
    if (props.status === 'grace') {
      title = dict.expiredTitle
      text = dict.expiredText(formatDate(lang, props.graceUntil ?? props.expiresAt ?? 0))
    } else if (props.status === 'deleted') {
      title = dict.deletedTitle
      text = dict.deletedText
    }
    return (
      <main className="flex min-h-screen flex-col bg-[rgb(247,248,253)]">
        {header}
        <section className="mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center px-5 py-16 sm:px-8">
          <div className={`${card} flex flex-col gap-4 text-center`}>
            <h1 className="m-0 text-[28px] font-medium leading-[1.2] text-[rgb(1,1,1)] sm:text-[34px]">{title}</h1>
            <p className="m-0 text-[16px] leading-[1.6] text-[rgb(110,110,110)]">{text}</p>
            <div className="mt-2 flex flex-col items-center gap-3">
              {props.status === 'grace' && reopen && (
                <a href={reopen.url} target="_blank" rel="noopener noreferrer" className={blackBtn} onClick={() => track(code, 'offer', 'reopen')}>
                  {dict.offers.reopen.cta}
                  {reopen.price && <span className="opacity-70">{reopen.price}</span>}
                </a>
              )}
              {props.status !== 'draft' && (
                <a
                  href={`${contactUrl}?text=${encodeURIComponent(`https://www.sabshots.com/transfer/${code}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={props.status === 'grace' && reopen ? whiteBtn : blackBtn}
                >
                  <WhatsAppGlyph size={16} />
                  {props.status === 'grace' ? dict.reopenAsk : dict.contact}
                </a>
              )}
            </div>
          </div>
        </section>
        {footer}
      </main>
    )
  }

  // ---------- gallery ----------
  const originals = photos.filter((p) => !p.r)
  const retouchedPhotos = photos.filter((p) => p.r)
  const cover = originals.find((p) => p.idx === props.coverIdx) ?? originals[0] ?? photos[0]
  const pile = [cover, ...originals.filter((p) => p !== cover)].filter(Boolean).slice(0, 3)
  // Orders still being retouched: the latest promised date covers them all.
  const pending = props.retouchOrders.filter((o) => !o.deliveredAt)
  const pendingDue = pending.length > 0 ? Math.max(...pending.map((o) => retouchDueAt(o.paidAt))) : null
  const letter = props.customLetter ? letterBody(props.customLetter) : letterFor(lang, props.sessionType, props.name, props.standardLetters[lang])
  // With Stripe set up, retouching and tips are sold on the page itself.
  const shop = props.payEnabled && props.status === 'active' && props.expiresAt !== null
  const offers = props.offers.filter((o) => o.id !== 'reopen' && !(shop && (o.id === 'retouch' || o.id === 'tip')))

  return (
    <main className="flex min-h-screen flex-col bg-[rgb(247,248,253)]">
      {props.isAdminPreview && (
        <div className="bg-[rgb(1,1,1)] px-4 py-2.5 text-center text-[13px] text-white">
          Aperçu réservé à l&apos;administrateur. Le client ne voit pas encore cette galerie.
        </div>
      )}
      {header}

      {payPending && (
        <div className="mx-auto w-full max-w-[720px] px-5 pt-6 sm:px-8">
          <p
            role="status"
            className="tx-rise m-0 flex items-center gap-2.5 rounded-[18px] bg-white px-4 py-3 text-[14px] leading-[1.5] text-[rgb(60,60,60)] ring-1 ring-[rgb(234,236,241)]"
          >
            {payPending === 'checking' && <SpinnerIcon size={16} />}
            {payPending === 'slow' ? ext.confirmSlowOpen : ext.confirming}
          </p>
        </div>
      )}

      {/* Title and letter */}
      <section className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-8 px-5 pt-12 text-center sm:gap-10 sm:px-8 sm:pt-16">
        <h1 className="m-0 text-[clamp(32px,8vw,52px)] font-medium leading-[1.1] text-[rgb(1,1,1)]">{dict.heroTitle}</h1>
        <LetterEnvelope dict={dict} text={letter} signature={SIGNATURE} tint={pile[0] ? photoUrl(code, pile[0].idx, 'thumb') : undefined} />
      </section>

      {/* Download */}
      <section id="download" className="mx-auto w-full max-w-[720px] scroll-mt-6 px-5 pt-10 sm:px-8 sm:pt-12">
        <div className={`${primaryCard} px-4 sm:px-8`}>
          <DownloadPanel
            code={code}
            zip={props.zip}
            dict={dict}
            lang={lang}
            whatsapp={props.whatsapp}
            expiry={
              props.expiresAt ? (
                <span className="inline-flex items-center gap-1.5 py-1 text-[13px] text-[rgb(124,124,124)]">
                  <ClockIcon size={14} />
                  {dict.availableUntil(formatDate(lang, props.expiresAt))}
                </span>
              ) : undefined
            }
            onAllDone={askReview}
          />
        </div>
      </section>

      {/* Retouched photos, once delivered */}
      {retouchedPhotos.length > 0 && (
        <section className="mx-auto w-full max-w-[720px] px-5 pt-6 sm:px-8">
          <RetouchedCard code={code} photos={retouchedPhotos} dict={dict} t={ext} mode={mode} zipCount={props.zip.length} onOpen={openGallery} onComplete={askReview} />
        </section>
      )}

      {/* Gallery entry */}
      <section className="mx-auto w-full max-w-[720px] px-5 pt-6 sm:px-8">
        <button type="button" onClick={openGallery} className={`${primaryCard} tx-press tx-pile flex w-full items-center gap-4 text-left sm:gap-5`}>
          <PhotoPile code={code} photos={pile} />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[18px] font-medium text-[rgb(1,1,1)] min-[380px]:text-[19px] sm:text-[21px]">{dict.galleryOpen}</span>
            <span className="text-[14px] leading-[1.45] text-[rgb(110,110,110)]">{dict.gallerySub}</span>
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[rgb(1,1,1)] text-white sm:h-10 sm:w-10">
            <ChevronRightIcon size={18} />
          </span>
        </button>
      </section>

      {/* End date and paid new dates */}
      {shop && props.expiresAt && (
        <ExpirySection
          code={code}
          lang={lang}
          t={ext}
          expiresAt={props.expiresAt}
          maxPaidDays={props.maxPaidDays}
          photoCount={originals.length}
          now={props.serverNow}
        />
      )}

      {/* Review */}
      {props.reviewUrl && (
        <section className="mx-auto w-full max-w-[720px] px-5 pt-16 sm:px-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex gap-1 text-[rgb(1,1,1)]" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <StarIcon key={i} size={20} />
              ))}
            </div>
            <h2 className="m-0 text-[24px] font-medium leading-[1.25] text-[rgb(1,1,1)] sm:text-[28px]">{dict.reviewTitle}</h2>
            <p className="m-0 max-w-[480px] text-[15px] leading-[1.6] text-[rgb(110,110,110)]">{dict.reviewText}</p>
            <a href={props.reviewUrl} target="_blank" rel="noopener noreferrer" className={`${blackBtn} text-center leading-tight`} onClick={onReviewClick}>
              {dict.reviewButton[props.reviewPlatform]}
              <ArrowUpRight size={15} />
            </a>
          </div>
        </section>
      )}

      {/* Retouching and tip */}
      {shop && props.expiresAt && (
        <AddOns
          code={code}
          lang={lang}
          dict={dict}
          t={ext}
          photos={originals}
          retouched={props.retouched}
          pendingQty={pending.reduce((sum, o) => sum + o.qty, 0)}
          pendingDue={pendingDue}
          mailOn={props.mailOn}
          tipped={props.tipped}
          expiresAt={props.expiresAt}
          now={props.serverNow}
        />
      )}

      {/* Offers */}
      {offers.length > 0 && (
        <section className="mx-auto w-full max-w-[1100px] px-5 pt-10 sm:px-8">
          <h2 className="m-0 mb-5 text-[24px] font-medium text-[rgb(1,1,1)] sm:text-[28px]">{dict.offersTitle}</h2>
          <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
            {offers.map((o) => (
              <li key={o.id} className={`${card} flex flex-col gap-3`}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="m-0 text-[19px] font-medium text-[rgb(1,1,1)]">{dict.offers[o.id].title}</h3>
                  {o.price && <span className="shrink-0 text-[15px] text-[rgb(124,124,124)]">{o.price}</span>}
                </div>
                <p className="m-0 flex-1 text-[15px] leading-[1.6] text-[rgb(110,110,110)]">{dict.offers[o.id].text}</p>
                <a
                  href={o.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${whiteBtn} self-start`}
                  onClick={() => track(code, 'offer', o.id)}
                >
                  {dict.offers[o.id].cta}
                  <ArrowUpRight size={15} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {footer}

      {gallery !== 'closed' && (
        <GalleryOverlay
          code={code}
          photos={photos}
          sections={retouchedPhotos.length > 0 ? { retouched: ext.sectionRetouched, all: ext.sectionAll, badge: ext.retouchedBadge } : null}
          dict={dict}
          lang={lang}
          mode={mode}
          zipCount={props.zip.length}
          closing={gallery === 'closing'}
          selected={selected}
          onToggle={toggleSelected}
          onSelectAll={selectAll}
          onClear={clearSelection}
          onOpenPhoto={openPhoto}
          onClose={closeGallery}
          onClosed={() => setGallery('closed')}
          onComplete={askReview}
        />
      )}

      {photoIndex !== null && photos[photoIndex] && (
        <Lightbox
          code={code}
          photos={photos}
          index={photoIndex}
          dict={dict}
          lang={lang}
          mode={mode}
          selected={selected}
          onToggle={toggleSelected}
          onIndex={showPhoto}
          onClose={closePhoto}
        />
      )}

      {celebrate !== 'hidden' && props.expiresAt && props.paidOrder && (
        <PaidCelebration
          code={code}
          lang={lang}
          t={ext}
          expiresAt={props.expiresAt}
          order={props.paidOrder}
          mailOn={props.mailOn}
          closing={celebrate === 'closing'}
          onClose={() => setCelebrate('closing')}
          onClosed={() => {
            setCelebrate('hidden')
            document.getElementById('download')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }}
        />
      )}

      {prompt !== 'hidden' && (
        <ReviewPrompt
          dict={dict}
          url={props.reviewUrl}
          platform={props.reviewPlatform}
          closing={prompt === 'closing'}
          onReview={() => {
            onReviewClick()
            setPrompt('closing')
          }}
          onClose={() => setPrompt('closing')}
          onClosed={() => setPrompt('hidden')}
        />
      )}
    </main>
  )
}

// Three photos fanned out like prints on a table.
function PhotoPile({ code, photos }: { code: string; photos: ViewPhoto[] }) {
  const pose = [
    'tx-pile-1 -rotate-[8deg] -translate-x-[9px] translate-y-[3px]',
    'tx-pile-3 rotate-[7deg] translate-x-[9px] translate-y-[3px]',
    'z-10',
  ]
  const order = [photos[1], photos[2], photos[0]]
  return (
    <span className="relative block h-[84px] w-[84px] shrink-0" aria-hidden="true">
      {order.map((p, i) =>
        p ? (
          <span
            key={p.idx}
            className={`absolute left-[12px] top-[4px] block h-[76px] w-[60px] overflow-hidden rounded-[10px] border-[3px] border-white bg-[rgb(232,234,240)] shadow-[0_4px_14px_rgba(0,0,0,0.12)] ${pose[i]}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
            <img src={photoUrl(code, p.idx, 'thumb')} alt="" width={p.w} height={p.h} className="h-full w-full object-cover" />
          </span>
        ) : null
      )}
    </span>
  )
}

// Soft footer: the logo and a few doors back to the site, plus an easy way to
// recommend SabShots to a friend.
function SoftFooter({ dict, code }: { dict: Dict; code: string }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    track(code, 'share')
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'SabShots', text: dict.shareText, url: SITE_URL })
        return
      }
      await navigator.clipboard.writeText(SITE_URL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Cancelled by the client.
    }
  }
  const link = 'min-h-[44px] inline-flex items-center text-[14px] text-white/65 no-underline transition-colors hover:text-white'
  return (
    <footer className="mt-20 w-full rounded-t-[32px] bg-[rgb(1,1,1)] text-white">
      <div
        className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-5 px-5 pt-12 sm:px-8"
        style={{ paddingBottom: 'calc(48px + env(safe-area-inset-bottom))' }}
      >
        <a href={SITE_URL} target="_blank" rel="noopener" aria-label="SabShots" className="flex items-center">
          <Image src="/assets/logo-white.svg" alt="SabShots" width={1500} height={293} style={{ width: 112, height: 'auto' }} />
        </a>
        <nav className="flex flex-wrap justify-center gap-x-6">
          <a className={link} href={SITE_URL} target="_blank" rel="noopener">
            {dict.footerHome}
          </a>
          <a className={link} href={`${SITE_URL}experiences`} target="_blank" rel="noopener">
            {dict.footerSessions}
          </a>
          <a className={link} href={`${SITE_URL}blog`} target="_blank" rel="noopener">
            {dict.footerBlog}
          </a>
          <a className={link} href="https://www.instagram.com/sab.shots/" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
        </nav>
        <button
          type="button"
          onClick={() => void share()}
          className="tx-press inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-full border border-white/25 px-5 text-[14px] text-white hover:bg-white/10"
        >
          <ShareIcon size={16} />
          {copied ? dict.linkCopied : dict.footerShare}
        </button>
      </div>
    </footer>
  )
}
