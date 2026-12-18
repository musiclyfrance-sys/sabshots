'use client'

// Add-ons of the delivery page, paid by card through Stripe: retouching of
// the photos the client picks (for those who did not take it when booking,
// or want more), and a tip. Retouching opens the full-screen picker; a tip
// amount opens the confirmation sheet directly.
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { RETOUCH_MIN, RETOUCH_UNIT, TIP_AMOUNTS, type Lang } from '@/lib/transfer/config'
import { formatDay, type Dict } from '@/lib/transfer/i18n'
import { formatPrice, type ExtendTexts } from '@/lib/transfer/i18n-extend'
import ConfirmSheet from './ConfirmSheet'
import RetouchPicker from './RetouchPicker'
import { photoUrl, startCheckout, track, type DeviceMode } from './client'
import { CheckIcon, HeartIcon, SparklesIcon } from './icons'
import type { ViewPhoto } from './TransferView'

interface Props {
  code: string
  lang: Lang
  dict: Dict
  t: ExtendTexts
  mode: DeviceMode
  photos: ViewPhoto[]
  retouched: number[]
  bought: boolean // the client already has retouched photos (bought here or elsewhere)
  pendingQty: number // photos ordered and not delivered yet
  pendingDue: number | null // latest promised delivery date of those
  mailOn: boolean
  tipped: number
  expiresAt: number
  now: number
}

type Layer = 'hidden' | 'open' | 'closing'

const FAN_LEFT = 'tx-pile-1 -rotate-[9deg] -translate-x-[58px] translate-y-[6px]'
const FAN_RIGHT = 'tx-pile-3 rotate-[8deg] translate-x-[58px] translate-y-[6px]'
const FAN_CENTER = 'z-10'

export default function AddOns({ code, lang, dict, t, mode, photos, retouched, bought, pendingQty, pendingDue, mailOn, tipped, expiresAt, now }: Props) {
  const [picker, setPicker] = useState<Layer>('hidden')
  const [tip, setTip] = useState<{ amount: number; closing: boolean } | null>(null)
  const left = photos.length - retouched.length
  const unit = formatPrice(lang, RETOUCH_UNIT)
  const showRetouch = retouched.length > 0 || photos.length >= RETOUCH_MIN

  // The picker has its own history entry: the back button closes it.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const tx = (e.state as { tx?: string } | null)?.tx
      if (tx !== 'retouch') setPicker((p) => (p === 'open' ? 'closing' : p))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const openPicker = () => {
    window.history.pushState({ tx: 'retouch' }, '')
    setPicker('open')
    track(code, 'offer', 'retouch', lang)
  }
  const closePicker = useCallback(() => {
    if ((window.history.state as { tx?: string } | null)?.tx === 'retouch') window.history.back()
    else setPicker('closing')
  }, [])

  // Three photos of the session for the card, spread through the gallery,
  // the middle one on top.
  const at = (f: number) => photos[Math.floor(f * (photos.length - 1))]
  const fan =
    photos.length >= 3
      ? [
          { p: at(0.2), pose: FAN_LEFT },
          { p: at(0.8), pose: FAN_RIGHT },
          { p: at(0.5), pose: FAN_CENTER },
        ]
      : photos.slice(0, 1).map((p) => ({ p, pose: FAN_CENTER }))

  return (
    <section className="mx-auto w-full max-w-[720px] px-5 pt-16 sm:px-8" aria-labelledby="tx-addons-title">
      <h2 id="tx-addons-title" className="m-0 mb-5 text-center text-[24px] font-medium leading-[1.25] text-[rgb(1,1,1)] sm:text-[28px]">
        {t.addonsTitle}
      </h2>

      {/* Retouching */}
      {showRetouch && (
        <div className="tx-pile overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_18px_44px_-18px_rgba(16,24,40,0.20)] ring-1 ring-[rgb(234,236,241)]">
          <div className="relative flex h-[210px] items-center justify-center overflow-hidden bg-[rgb(247,248,253)] sm:h-[240px]" aria-hidden="true">
            {fan[0] && (
              // eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker
              <img src={photoUrl(code, fan[fan.length - 1].p.idx, 'thumb')} alt="" className="tx-ambient absolute inset-0 h-full w-full object-cover opacity-30" />
            )}
            <div className="relative -mt-4 h-[140px] w-[112px] sm:h-[160px] sm:w-[128px]">
              {fan.map(({ p, pose }) => (
                <span
                  key={p.idx}
                  className={`absolute inset-0 block overflow-hidden rounded-[14px] border-[4px] border-white bg-[rgb(232,234,240)] shadow-[0_10px_30px_-8px_rgba(0,0,0,0.3)] ${pose}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by the Worker */}
                  <img src={photoUrl(code, p.idx, 'thumb')} alt="" width={p.w} height={p.h} className="h-full w-full object-cover" />
                </span>
              ))}
            </div>
            <span className="absolute bottom-3.5 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/90 px-3 py-1.5 text-[12px] font-medium text-[rgb(1,1,1)] shadow-[0_4px_14px_rgba(0,0,0,0.08)] backdrop-blur">
              <SparklesIcon size={14} />
              {t.retouchBadge}
            </span>
          </div>

          <div className="flex flex-col gap-4 p-5 sm:p-8">
            {pendingQty > 0 && pendingDue !== null && (
              <div className="flex items-start gap-3 rounded-[18px] bg-[rgb(240,250,244)] p-4">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgb(37,211,102)] text-white">
                  <CheckIcon size={14} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-medium text-[rgb(1,1,1)]">{t.retouchOrdered(pendingQty)}</span>
                  <span className="text-[14px] leading-[1.45] text-[rgb(80,80,80)]">{t.retouchOrderedText(formatDay(lang, pendingDue), mailOn)}</span>
                </span>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <h3 className="m-0 text-[21px] font-medium leading-[1.25] text-[rgb(1,1,1)] sm:text-[24px]">{t.retouchTitle}</h3>
              <p className="m-0 text-[15px] leading-[1.6] text-[rgb(100,100,100)]">{t.retouchText}</p>
              <p className="m-0 text-[15px] font-medium text-[rgb(1,1,1)]">{t.retouchPrice(unit, RETOUCH_MIN)}</p>
            </div>
            {!bought && (
              <ol className="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
                {t.retouchSteps.map((step, i) => (
                  <li
                    key={step}
                    className="tx-rise flex items-center gap-3 rounded-[16px] bg-[rgb(247,248,253)] px-3.5 py-3 text-[14px] leading-[1.35] text-[rgb(40,40,40)] sm:flex-col sm:items-start sm:gap-2"
                    style={{ '--d': `${i * 90}ms` } as CSSProperties}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgb(1,1,1)] text-[12px] font-medium text-white">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            )}
            {left >= RETOUCH_MIN && (
              <button
                type="button"
                onClick={openPicker}
                className={`tx-press inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-[16px] font-medium ${
                  bought
                    ? 'border border-[rgb(225,227,232)] bg-white text-[rgb(1,1,1)] hover:bg-[rgb(247,248,253)]'
                    : 'tx-shine bg-[rgb(1,1,1)] text-white hover:opacity-90'
                }`}
              >
                <SparklesIcon size={18} />
                {bought ? t.retouchMore : t.retouchCta}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tip */}
      <div className={`${showRetouch ? 'mt-10 sm:mt-12' : ''} flex flex-col gap-4 rounded-[28px] bg-white p-5 ring-1 ring-[rgb(234,236,241)] sm:p-8`}>
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[rgb(247,248,253)] text-[rgb(1,1,1)]">
            <HeartIcon size={20} />
          </span>
          <div className="flex flex-col gap-1">
            <h3 className="m-0 text-[19px] font-medium leading-[1.3] text-[rgb(1,1,1)]">{tipped > 0 ? t.tipThanks : t.tipTitle}</h3>
            <p className="m-0 text-[15px] leading-[1.6] text-[rgb(100,100,100)]">{t.tipText}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {TIP_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => {
                setTip({ amount, closing: false })
                track(code, 'offer', `tip-${amount}`, lang)
              }}
              className="tx-press min-h-[52px] rounded-full border border-[rgb(225,227,232)] bg-white text-[16px] font-medium tabular-nums text-[rgb(1,1,1)] hover:border-[rgb(1,1,1)]"
            >
              {formatPrice(lang, amount)}
            </button>
          ))}
        </div>
      </div>

      {picker !== 'hidden' && (
        <RetouchPicker
          code={code}
          lang={lang}
          dict={dict}
          t={t}
          mode={mode}
          photos={photos}
          retouched={retouched}
          mailOn={mailOn}
          expiresAt={expiresAt}
          now={now}
          closing={picker === 'closing'}
          onClose={closePicker}
          onClosed={() => setPicker('hidden')}
        />
      )}

      {tip && (
        <ConfirmSheet
          t={t}
          title={t.tipConfirmTitle(formatPrice(lang, tip.amount))}
          price={formatPrice(lang, tip.amount)}
          closing={tip.closing}
          onConfirm={() => startCheckout(code, { kind: 'tip', amount: tip.amount }, lang).then(() => {})}
          onClose={() => setTip((s) => (s ? { ...s, closing: true } : s))}
          onClosed={() => setTip(null)}
        >
          <div className="flex items-center gap-3.5 rounded-[18px] bg-[rgb(247,248,253)] p-4">
            <span className="tx-heart flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[rgb(1,1,1)] shadow-[0_4px_14px_rgba(0,0,0,0.08)]">
              <HeartIcon size={20} />
            </span>
            <p className="m-0 text-[15px] leading-[1.55] text-[rgb(70,70,70)]">{t.tipConfirmText}</p>
          </div>
        </ConfirmSheet>
      )}
    </section>
  )
}
