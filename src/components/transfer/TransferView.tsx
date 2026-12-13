'use client'

// Client delivery page. Short on purpose, so nothing important needs scrolling:
// title, the letter folded in an envelope, the download block, a card that
// opens the gallery as its own page, the review, the offers and a soft footer.
// Shown in the phone's language, with a selector to change it.
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  isLang,
  LANG_LABELS,
  LANGS,
  type Lang,
  type SessionStatus,
  type SessionType,
  type Source,
} from '@/lib/transfer/config'
import { DICTS, formatDate, letterBody, letterFor, SIGNATURE, type Dict } from '@/lib/transfer/i18n'
import type { OfferId, ReviewPlatform } from '@/lib/transfer/settings'
import { WhatsAppGlyph } from '@/components/icons'
import { detectMode, photoUrl, track, type DeviceMode } from './client'
import DownloadPanel from './DownloadPanel'
import GalleryOverlay from './GalleryOverlay'
import LetterEnvelope from './LetterEnvelope'
import Lightbox from './Lightbox'
import ReviewPrompt from './ReviewPrompt'
import { ArrowUpRight, ChevronRightIcon, ClockIcon, ShareIcon, StarIcon } from './icons'

export interface ViewPhoto {
  idx: number
  w: number
  h: number
  size: number
  name: string
}

export interface TransferViewProps {
  code: string
  name: string
  sessionType: SessionType
  source: Source
  customLetter: string | null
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
}

const LANG_KEY = 'sabshots-transfer-lang'
const SITE_URL = 'https://www.sabshots.com/'
const noop = () => () => {}

const card = 'rounded-[26px] border border-[rgb(236,238,242)] bg-white p-5 sm:p-8'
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

  const detectedMode = useSyncExternalStore<DeviceMode>(noop, detectMode, () => 'zip')
  const [modeOverride, setModeOverride] = useState<DeviceMode | null>(null)
  const mode = modeOverride ?? detectedMode

  const [gallery, setGallery] = useState<GalleryState>('closed')
  const [photoIndex, setPhotoIndex] = useState<number | null>(null)
  const [selected, setSelected] = useState<Set<number>>(() => new Set())
  const [prompt, setPrompt] = useState<PromptState>('hidden')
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
      if (tx) setGallery('open')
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
      <label className="relative flex items-center">
        <span className="sr-only">{dict.language}</span>
        <select
          value={lang}
          onChange={(e) => isLang(e.target.value) && changeLang(e.target.value)}
          className="min-h-[44px] cursor-pointer appearance-none rounded-full border border-[rgb(225,227,232)] bg-white py-2 pl-4 pr-9 text-[14px] text-[rgb(1,1,1)]"
        >
          {LANGS.map((l) => (
            <option key={l} value={l}>
              {LANG_LABELS[l]}
            </option>
          ))}
        </select>
        <svg className="pointer-events-none absolute right-3.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </label>
    </header>
  )

  const contactUrl = `https://wa.me/${props.whatsapp}`
  const footer = <SoftFooter dict={dict} code={code} />

  // ---------- gallery not available (draft, expired, deleted) ----------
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
  const cover = photos.find((p) => p.idx === props.coverIdx) ?? photos[0]
  const pile = [cover, ...photos.filter((p) => p !== cover)].filter(Boolean).slice(0, 3)
  const letter = props.customLetter ? letterBody(props.customLetter) : letterFor(lang, props.sessionType, props.name)
  const offers = props.offers.filter((o) => o.id !== 'reopen')

  return (
    <main className="flex min-h-screen flex-col bg-[rgb(247,248,253)]">
      {props.isAdminPreview && (
        <div className="bg-[rgb(1,1,1)] px-4 py-2.5 text-center text-[13px] text-white">
          Aperçu réservé à l&apos;administrateur. Le client ne voit pas encore cette galerie.
        </div>
      )}
      {header}

      {/* Title and letter */}
      <section className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-5 px-5 pb-2 pt-10 text-center sm:px-8 sm:pt-14">
        {props.expiresAt && (
          <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] text-[rgb(110,110,110)]">
            <ClockIcon size={14} />
            {dict.availableUntil(formatDate(lang, props.expiresAt))}
          </span>
        )}
        <h1 className="m-0 text-[clamp(32px,8vw,52px)] font-medium leading-[1.1] text-[rgb(1,1,1)]">{dict.heroTitle}</h1>
        <LetterEnvelope dict={dict} text={letter} signature={SIGNATURE} />
      </section>

      {/* Download */}
      <section id="download" className="mx-auto w-full max-w-[720px] scroll-mt-6 px-5 pt-6 sm:px-8">
        <div className={`${card} px-4 sm:px-8`}>
          <DownloadPanel
            code={code}
            photos={photos}
            zip={props.zip}
            dict={dict}
            lang={lang}
            mode={mode}
            defaultMode={detectedMode}
            onMode={setModeOverride}
            whatsapp={props.whatsapp}
            onAllDone={askReview}
          />
        </div>
      </section>

      {/* Gallery entry */}
      <section className="mx-auto w-full max-w-[720px] px-5 pt-4 sm:px-8">
        <button type="button" onClick={openGallery} className={`${card} tx-press tx-pile flex w-full items-center gap-5 text-left hover:border-[rgb(220,223,230)]`}>
          <PhotoPile code={code} photos={pile} />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[19px] font-medium text-[rgb(1,1,1)] sm:text-[21px]">{dict.galleryOpen}</span>
            <span className="text-[14px] leading-[1.45] text-[rgb(110,110,110)]">
              {dict.photoCount(photos.length)}. {dict.gallerySub}
            </span>
          </span>
          <ChevronRightIcon size={20} className="shrink-0 text-[rgb(124,124,124)]" />
        </button>
      </section>

      {/* Review */}
      {props.reviewUrl && (
        <section className="mx-auto w-full max-w-[720px] px-5 pt-10 sm:px-8">
          <div className={`${card} flex flex-col items-center gap-4 text-center`}>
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

      {/* Contact */}
      <section className="flex justify-center px-5 pt-10">
        <a href={contactUrl} target="_blank" rel="noopener noreferrer" className={blackBtn}>
          <WhatsAppGlyph size={16} />
          {dict.contact}
        </a>
      </section>

      {footer}

      {gallery !== 'closed' && (
        <GalleryOverlay
          code={code}
          photos={photos}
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
  const link = 'min-h-[44px] inline-flex items-center text-[14px] text-[rgb(110,110,110)] no-underline hover:text-[rgb(1,1,1)]'
  return (
    <footer className="mx-auto mt-14 flex w-full max-w-[720px] flex-col items-center gap-4 px-5 pb-14 sm:px-8">
      <div className="mb-4 h-px w-full bg-[rgb(232,234,240)]" />
      <a href={SITE_URL} target="_blank" rel="noopener" aria-label="SabShots" className="flex items-center">
        <Image src="/assets/logo-dark.svg" alt="SabShots" width={1500} height={293} style={{ width: 96, height: 'auto' }} />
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
      <button type="button" onClick={() => void share()} className={`${whiteBtn} min-h-[44px] px-5 text-[14px]`}>
        <ShareIcon size={16} />
        {copied ? dict.linkCopied : dict.footerShare}
      </button>
    </footer>
  )
}
