'use client'

// Shown once Yassir delivers a retouching order: the retouched photos fanned
// out, a download of those photos only, and a way into the gallery, where
// they come first under their own heading.
import type { Dict } from '@/lib/transfer/i18n'
import type { ExtendTexts } from '@/lib/transfer/i18n-extend'
import ActionButton, { type ActionState } from './ActionButton'
import { photoUrl, type DeviceMode } from './client'
import { SparklesIcon } from './icons'
import type { ViewPhoto } from './TransferView'
import { useSaveJob } from './useSaveJob'

interface Props {
  code: string
  photos: ViewPhoto[] // retouched photos only
  dict: Dict
  t: ExtendTexts
  mode: DeviceMode
  zipCount: number
  onOpen: () => void
  onComplete: () => void
}

const pose = ['tx-pile-1 -rotate-[8deg] -translate-x-[9px] translate-y-[3px]', 'tx-pile-3 rotate-[7deg] translate-x-[9px] translate-y-[3px]', 'z-10']

export default function RetouchedCard({ code, photos, dict, t, mode, zipCount, onOpen, onComplete }: Props) {
  const job = useSaveJob({ code, mode, zipCount, onComplete })
  const s = job.state
  const state: ActionState = s.phase === 'busy' ? 'busy' : s.phase === 'ready' ? 'ready' : s.phase === 'done' ? 'done' : 'idle'
  const label = s.phase === 'ready' ? dict.saveNow : s.phase === 'done' ? dict.saved : s.phase === 'error' ? dict.retry : t.readyDownload
  const fan = [photos[1], photos[2], photos[0]]

  return (
    <div className="tx-rise tx-pile flex flex-col gap-5 rounded-[28px] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05),0_18px_44px_-18px_rgba(16,24,40,0.20)] ring-1 ring-[rgb(234,236,241)] sm:p-8">
      <div className="flex items-center gap-4 sm:gap-5">
        <span className="relative block h-[84px] w-[84px] shrink-0" aria-hidden="true">
          {fan.map((p, i) =>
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
          <span className="absolute -right-1 -top-1 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-[rgb(1,1,1)] text-white shadow-[0_4px_12px_rgba(0,0,0,0.2)]">
            <SparklesIcon size={14} />
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[18px] font-medium leading-[1.25] text-[rgb(1,1,1)] min-[380px]:text-[19px] sm:text-[21px]">{t.readyTitle}</span>
          <span className="text-[14px] leading-[1.45] text-[rgb(110,110,110)]">{t.readySub(photos.length)}</span>
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <ActionButton state={state} label={label} size="lg" className="w-full" onClick={() => void job.start(photos, false)} />
        <button
          type="button"
          onClick={onOpen}
          className="tx-press inline-flex min-h-[48px] items-center justify-center rounded-full border border-[rgb(225,227,232)] bg-white px-5 text-[15px] text-[rgb(1,1,1)] hover:bg-[rgb(247,248,253)]"
        >
          {t.readyOpen}
        </button>
      </div>
    </div>
  )
}
