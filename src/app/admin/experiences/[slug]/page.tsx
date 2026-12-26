'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import type { Area } from 'react-easy-crop'
import AdminHeader from '@/components/admin/AdminHeader'
import { CoverAltField } from '@/components/admin/CoverAltField'
import CropModal from '@/components/admin/CropModal'
import { heldChanges } from '@/components/admin/held-changes'
import { ExperiencePhotosGrid } from '@/components/admin/ExperiencePhotosGrid'
import PairListEditor from '@/components/admin/PairListEditor'
import { useContent } from '@/components/admin/useContent'
import { useLeaveGuard } from '@/components/admin/useLeaveGuard'
import { uploadImage, bakeCrop } from '@/components/admin/upload-image'
import { getExperience, type Experience } from '@/lib/experiences'
import { fallbackCover, faqTitle, mergeExperience, photoshootSubject, writtenCoverAlt } from '@/lib/experience-merge'
import type { CmsAlbum, CmsExperienceOverride, CmsPhoto } from '@/lib/cms/types'

const TEXT_KEYS = [
  'name', 'cardTagline', 'h1', 'heroSubtitle', 'badge', 'galleryH2', 'gallerySubtitle',
  'introH2', 'spotsH2', 'faqH2', 'titleTag', 'metaDescription',
] as const
type TextKey = (typeof TEXT_KEYS)[number]

// Longer, these two push the top of the public page off a phone screen.
const MAX_LENGTH: Partial<Record<TextKey, number>> = { name: 40, badge: 45 }

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// A created page whose name is being retyped gets a stand-in.
const pageName = (o: CmsExperienceOverride, seed: Experience | undefined) => o.name?.trim() || seed?.name || 'Sans titre'

// The texts of an original page, shown until they are rewritten here. The title of its
// questions is built from its name, unless the page has its own.
const originalTexts = (seed: Experience | undefined, name: string) =>
  seed && { ...seed, faqH2: seed.faqH2 ?? faqTitle(name) }

// Alt text of a photo nobody has described: on its arrival, then at each save while it is empty.
const plainAlt = (name: string) => `${photoshootSubject(name)} photoshoot in Paris by SabShots`

// What content.json stores: only what differs from the original page, so an emptied
// field goes back to its original text. An emptied list is kept when the original
// page has one, because it hides that section. Returns null when nothing is left to
// store; a created page always remains, since its entry IS the page.
function cleanOverride(o: CmsExperienceOverride, seed: Experience | undefined): CmsExperienceOverride | null {
  const next: CmsExperienceOverride = { ...o }
  const name = pageName(o, seed)
  const original = originalTexts(seed, name)
  for (const key of TEXT_KEYS) {
    const text = o[key]?.trim()
    next[key] = text && text !== original?.[key] ? text : undefined
  }
  next.cardImageAlt = o.cardImageAlt?.trim() || undefined
  if (o.cardImage || !next.cardImageAlt) next.cardImageAltFor = undefined
  const paragraphs = (o.introParagraphs ?? []).join('\n\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  next.introParagraphs = paragraphs.length > 0 && !same(paragraphs, seed?.introParagraphs) ? paragraphs : undefined
  const spots = o.spots
    ?.map((s) => ({ title: s.title.trim(), text: s.text.trim() }))
    .filter((s) => s.title || s.text)
  next.spots = same(spots, seed?.spots ?? []) ? undefined : spots
  const faq = o.faq
    ?.map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
    .filter((f) => f.question || f.answer)
  next.faq = same(faq, seed?.faq ?? []) ? undefined : faq
  next.galleryPhotos = o.galleryPhotos?.length
    ? o.galleryPhotos.map((p) => (p.template ? p : { ...p, alt: p.alt.trim() || plainAlt(name) }))
    : undefined
  const stored = JSON.parse(JSON.stringify(next)) as CmsExperienceOverride // drops the undefined keys
  return seed && Object.keys(stored).length === 0 ? null : stored
}

// Why the page cannot be saved as it is, or an empty string.
function saveProblem(o: CmsExperienceOverride, isCustom: boolean, hasCover: boolean): string {
  if (isCustom && !o.name?.trim()) return 'Donne un nom à cette expérience avant d’enregistrer.'
  if (isCustom && !o.draft && !hasCover) return 'Une page en ligne a besoin d’une image. Ajoute une cover ou au moins une photo, ou passe-la en brouillon.'
  if (o.spots?.some((s) => !s.title.trim() !== !s.text.trim())) return 'Un lieu conseillé est à moitié rempli. Complète-le ou supprime-le.'
  if (o.faq?.some((f) => !f.question.trim() !== !f.answer.trim())) return 'Une question est à moitié remplie. Complète-la ou supprime-la.'
  return ''
}

// The photos a page shows while it has none of its own, as an editable copy: the
// first six of its album, all in landscape because that is how the page displays
// them, or the ones written with the page when the album is missing.
function inheritedPhotos(album: CmsAlbum | undefined, seed: Experience | undefined): CmsPhoto[] {
  if (album?.photos.length) {
    return album.photos.slice(0, 6).map((p) => ({ ...p, wide: true, crop: p.wide ? p.crop : undefined }))
  }
  return (seed?.galleryPhotos ?? []).map((p, i) => ({ id: `origine-${i}`, src: p.src, alt: p.alt, wide: true }))
}

const fieldStyle: React.CSSProperties = {
  width: '100%', padding: '11px 13px', borderRadius: '11px',
  border: '1px solid rgb(224,226,232)', fontSize: '14px', fontFamily: 'inherit', background: 'white',
}
// Safari keeps a select 22px high unless its native look is removed, arrow included.
const selectStyle: React.CSSProperties = {
  ...fieldStyle, maxWidth: '380px', cursor: 'pointer', appearance: 'none', padding: '11px 36px 11px 13px',
  background: `white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 13px center`,
}
const labelStyle: React.CSSProperties = { fontSize: '13px', fontWeight: 600, color: 'rgb(80,84,92)', marginBottom: '6px', display: 'block' }
const helpStyle: React.CSSProperties = { margin: '8px 0 0', fontSize: '12px', lineHeight: '17px', color: 'rgb(107,114,128)' }
const blockStyle: React.CSSProperties = { background: 'white', border: '1px solid rgb(236,238,242)', borderRadius: '16px', padding: '18px', marginBottom: '16px' }
const gridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '14px' }
const titleStyle: React.CSSProperties = { fontSize: '18px', fontWeight: 700, letterSpacing: '-0.01em', margin: '28px 0 12px' }
const smallBtn: React.CSSProperties = { padding: '9px 15px', borderRadius: '10px', border: '1px solid rgb(224,226,232)', background: 'white', fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: 'rgb(40,44,52)' }

function Field({ label, help, children }: { label: React.ReactNode; help?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block' }}><span style={labelStyle}>{label}</span>{children}</label>
      {help && <p style={helpStyle}>{help}</p>}
    </div>
  )
}

// Section folded by default, so the page stays as short as an album.
function Fold({ title, summary, children }: { title: string; summary: string; children: React.ReactNode }) {
  return (
    <details style={{ ...blockStyle, padding: 0, marginBottom: '12px' }}>
      <summary style={{ padding: '16px 18px', cursor: 'pointer', fontSize: '15px', fontWeight: 600 }}>
        {title}
        <span style={{ marginLeft: '10px', fontSize: '13px', fontWeight: 400, color: 'rgb(107,114,128)' }}>{summary}</span>
      </summary>
      <div style={{ padding: '2px 18px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>{children}</div>
    </details>
  )
}

const count = (n: number, one: string, many: string) => (n === 0 ? 'vide, cette partie est masquée sur la page' : `${n} ${n > 1 ? many : one}`)

export default function ExperienceEditor() {
  const slug = useParams<{ slug: string }>()?.slug
  const seed = slug ? getExperience(slug) : undefined
  const { content, loading, saving, error, notice, save } = useContent()
  const [override, setOverride] = useState<CmsExperienceOverride>({})
  const [dirty, setDirty] = useState(false)
  const [msg, setMsg] = useState('')
  const [problem, setProblem] = useState('')
  const [coverBusy, setCoverBusy] = useState(false)
  const [coverCropOpen, setCoverCropOpen] = useState(false)
  const [galleryBusy, setGalleryBusy] = useState(false)
  const coverRef = useRef<HTMLInputElement>(null)
  const msgTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const stored = slug ? content?.experiences?.[slug] : undefined
  const uploading = coverBusy || galleryBusy
  useLeaveGuard(dirty || saving || uploading, () => { if ((dirty || saving) && slug) heldChanges.set(slug, { base: stored, override }) })

  // Editable copy of the stored settings, filled during render on the first load only: a
  // save must not take back what arrived since the click.
  const [synced, setSynced] = useState(false)
  if (content && slug && !synced) {
    const held = heldChanges.get(slug)
    const found = held && same(held.base, stored) ? held.override : undefined
    setSynced(true)
    setOverride(found ?? structuredClone(stored ?? {}))
    if (found) setDirty(true)
  }
  useEffect(() => { if (synced && slug) heldChanges.delete(slug) }, [synced, slug])

  const isCustom = !seed
  const known = !!seed || !!stored?.custom

  // The page as it will be once saved. The stand-in name keeps its cover and suggested
  // texts on screen.
  const name = pageName(override, seed)
  const original = originalTexts(seed, name)
  const exp = slug ? mergeExperience(seed, cleanOverride({ ...override, name }, seed), slug) : null
  const album = content?.albums.find((a) => a.slug === exp?.coverAlbumSlug)
  const albumPhotos = inheritedPhotos(album, seed)
  const photos = override.galleryPhotos ?? albumPhotos
  const defaultAlt = plainAlt(name)

  // Cover shown on the card, and the full picture its crop starts from.
  const inheritedCover = exp ? fallbackCover(exp, override, album) : null
  const coverSrc = override.cardImage || inheritedCover?.src
  const writtenAlt = writtenCoverAlt(override, inheritedCover?.picture)
  const siteAlt = override.cardImage ? exp?.h1 : inheritedCover?.alt // used while none is written here
  const cropFrom = override.cardImage
    ? { src: override.cardImageOriginal || override.cardImage, crop: override.cardImageCrop }
    : album?.cover
      ? { src: album.coverOriginal || album.cover, crop: album.coverCrop }
      : photos[0]
        ? { src: photos[0].original || photos[0].src, crop: photos[0].wide ? photos[0].crop : undefined }
        : null

  // Also called by a photo that lands during a save: it then waits for the next one.
  function update(mut: (o: CmsExperienceOverride) => void) {
    setOverride((prev) => {
      const next = structuredClone(prev)
      mut(next)
      // The automatic alt texts follow the name of the page until they are rewritten.
      const [before, after] = [prev, next].map((o) => plainAlt(pageName(o, seed)))
      if (next.cardImageAlt === before) next.cardImageAlt = after
      next.galleryPhotos?.forEach((p) => { if (p.alt === before) p.alt = after })
      return next
    })
    setDirty(true)
    setProblem('')
  }

  function flash(text: string) {
    clearTimeout(msgTimer.current)
    setMsg(text)
    msgTimer.current = setTimeout(() => setMsg(''), 2500)
  }

  function setCover(src: string, original: string, alt: string | undefined, path?: string, crop?: Area) {
    update((o) => {
      o.cardImage = src
      o.cardImageOriginal = original
      o.cardImageAlt = alt
      o.cardImagePath = path
      o.cardImageCrop = crop
    })
  }

  async function onCoverFile(files: FileList | null) {
    if (!files?.[0] || !slug) return
    setCoverBusy(true)
    try {
      const res = await uploadImage(files[0], slug)
      setCover(res.url, res.url, undefined, res.path)
      update((o) => { o.cardImageAlt = plainAlt(pageName(o, seed)) }) // the name may have changed since
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setCoverBusy(false)
      if (coverRef.current) coverRef.current.value = ''
    }
  }

  async function onCoverCrop(percent: Area, pixels: Area) {
    if (!cropFrom) return
    const { url, path } = await bakeCrop(cropFrom.src, pixels)
    setCover(url, cropFrom.src, writtenAlt || (override.cardImage ? undefined : inheritedCover?.alt), path, percent)
    setCoverCropOpen(false)
  }

  function backToAlbum() {
    const question = albumPhotos.length > 0
      ? 'Reprendre les photos de l’album ? Les photos ajoutées à cette page en seront retirées, et les réglages faits sur les autres seront perdus.'
      : 'Choisir un album à la place ? Les photos ajoutées à cette page en seront retirées.'
    if (confirm(question)) update((o) => { delete o.galleryPhotos })
  }

  async function persist() {
    if (!content || !slug) return
    const reason = saveProblem(override, isCustom, !!coverSrc)
    setProblem(reason)
    if (reason) return
    const experiences = { ...(content.experiences ?? {}) }
    // An alt text identical to the one of the album is not copied, even with a space added.
    const cardImageAlt = writtenAlt?.trim() === siteAlt?.trim() ? undefined : writtenAlt
    const cleaned = cleanOverride({ ...override, cardImageAlt, cardImageAltFor: inheritedCover?.picture }, seed)
    if (cleaned) experiences[slug] = cleaned
    else delete experiences[slug]
    // Clean from the click on, so a photo that lands during the save still counts as unsaved.
    setOverride(cleaned ?? {})
    setDirty(false)
    const ok = await save({ ...content, experiences: Object.keys(experiences).length > 0 ? experiences : undefined })
    if (ok) flash('Enregistré ✓')
    else setDirty(true)
  }

  // Text field: shows the current text, or in grey the one used while it is empty.
  function text(key: TextKey, rows = 1) {
    const props = {
      value: override[key] ?? original?.[key] ?? '',
      placeholder: exp?.[key],
      maxLength: MAX_LENGTH[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { value } = e.target
        update((o) => { o[key] = value === original?.[key] ? undefined : value })
      },
    }
    return rows > 1
      ? <textarea {...props} rows={rows} style={{ ...fieldStyle, resize: 'vertical' }} />
      : <input {...props} style={fieldStyle} />
  }

  const canSave = dirty && !saving && !uploading

  // Whether the page is on the site right now, and what saving is about to change.
  const draftNotice = !override.draft
    ? stored?.draft ? 'Cette page n’est pas encore en ligne. Enregistre pour la publier.' : ''
    : stored?.draft
      ? 'Cette page est un brouillon, elle n’apparaît nulle part sur le site. Quand elle te plaît, clique sur «\u00a0Brouillon\u00a0» pour passer à «\u00a0Publié\u00a0», puis enregistre.'
      : 'Cette page est encore en ligne. Enregistre pour la retirer du site.'

  return (
    <>
      {/* The site hides horizontal overflow in a way that stops any bar from sticking:
          lifted on this page only, with the header free to scroll away. What the keyboard
          reaches stops below that bar, text areas grow with their text, and on a phone every
          button is large enough for a finger. */}
      <style>{`
        html { scroll-padding-top: 76px }
        body { overflow-x: clip }
        main textarea { field-sizing: content; min-height: 66px }
        @media (max-width: 767px) { main button { min-width: 44px; min-height: 44px } }
      `}</style>
      <div><AdminHeader /></div>
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '28px 24px 100px' }}>
        <Link href="/admin/experiences" style={{ color: 'rgb(107,114,128)', fontSize: '14px', textDecoration: 'none' }}>← Toutes les expériences</Link>

        {loading ? (
          <p style={{ color: 'rgb(107,114,128)', marginTop: '24px' }}>Chargement…</p>
        ) : !content ? (
          <p style={{ color: 'rgb(190,40,40)', marginTop: '24px' }}>Contenu indisponible. Recharge la page.</p>
        ) : !slug || !known || !exp ? (
          <p style={{ color: 'rgb(190,40,40)', marginTop: '24px' }}>Expérience introuvable.</p>
        ) : (
          <>
            {/* Title and save bar, kept in sight. On a phone only its last line stays. */}
            <div className="sticky -top-[54px] z-40 md:top-0" style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 0', marginBottom: '10px', flexWrap: 'wrap', background: 'rgb(244,245,248)' }}>
              <h1 className="max-md:max-w-[calc(100%-98px)] max-md:truncate" style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>{name}</h1>
              <Link href={stored?.draft ? `/admin/experiences/${slug}/apercu` : `/experiences/${slug}`} target="_blank" style={{ fontSize: '13px', color: 'rgb(107,114,128)' }}>
                {stored?.draft ? 'Aperçu ↗' : 'Voir la page ↗'}
              </Link>
              <div className="w-full md:w-auto" style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {msg && <span role="status" style={{ color: 'rgb(22,163,74)', fontSize: '14px', fontWeight: 600 }}>{msg}</span>}
                {notice && <span style={{ color: 'rgb(180,120,20)', fontSize: '14px' }}>{notice}</span>}
                {(problem || error) && <span role="alert" style={{ color: 'rgb(220,38,38)', fontSize: '13px' }}>{problem || error}</span>}
                {/* Kept together: a message must not put another button where Enregistrer was. */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  {isCustom && (
                    <button onClick={() => update((o) => { o.draft = !o.draft })} disabled={saving} style={{ padding: '10px 14px', borderRadius: '11px', border: '1px solid rgb(224,226,232)', background: override.draft ? 'white' : 'rgb(236,253,243)', color: override.draft ? 'rgb(120,124,132)' : 'rgb(22,163,74)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      {override.draft ? 'Brouillon' : 'Publié'}
                    </button>
                  )}
                  <button onClick={persist} disabled={!canSave} style={{ padding: '10px 18px', borderRadius: '11px', border: 'none', fontSize: '14px', fontWeight: 600, background: canSave ? 'rgb(37,211,102)' : 'rgb(220,222,228)', color: canSave ? 'white' : 'rgb(140,144,152)', cursor: canSave ? 'pointer' : 'default' }}>
                    {saving ? 'Enregistrement…' : uploading ? 'Envoi en cours…' : 'Enregistrer'}
                  </button>
                </div>
              </div>
            </div>

            {/* The page cannot be touched during a save. */}
            <div inert={saving}>
              {draftNotice && (
                <p style={{ background: 'rgb(254,243,199)', color: 'rgb(92,55,3)', borderRadius: '14px', padding: '12px 16px', fontSize: '14px', margin: '0 0 16px' }}>{draftNotice}</p>
              )}

              {/* Cover */}
              <div style={{ ...blockStyle, display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '220px', aspectRatio: '3 / 2', borderRadius: '12px', overflow: 'hidden', background: 'rgb(232,234,239)', flexShrink: 0 }}>
                  {coverSrc ? (
                    <Image src={coverSrc} alt={writtenAlt || siteAlt || name} fill style={{ objectFit: 'cover' }} sizes="220px" />
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'rgb(150,154,162)', fontSize: '13px' }}>Aucune cover</div>
                  )}
                </div>
                <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                  <span style={labelStyle}>Photo de couverture (3:2)</span>
                  <input ref={coverRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => onCoverFile(e.target.files)} />
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button onClick={() => coverRef.current?.click()} disabled={coverBusy} style={smallBtn}>{coverBusy ? 'Envoi…' : 'Changer la cover'}</button>
                    <button onClick={() => setCoverCropOpen(true)} disabled={!cropFrom || coverBusy} style={{ ...smallBtn, cursor: cropFrom ? 'pointer' : 'default', color: cropFrom ? 'rgb(40,44,52)' : 'rgb(170,174,182)' }}>Recadrer la cover</button>
                    {override.cardImage && inheritedCover && (
                      <button onClick={() => update((o) => { o.cardImage = o.cardImageOriginal = o.cardImageAlt = o.cardImagePath = o.cardImageCrop = undefined })} style={smallBtn}>
                        {album?.cover ? 'Reprendre la cover de l’album' : 'Reprendre la première photo'}
                      </button>
                    )}
                  </div>
                  <CoverAltField
                    value={writtenAlt ?? siteAlt ?? ''}
                    placeholder={siteAlt}
                    disabled={coverBusy}
                    onChange={(value) => update((o) => {
                      o.cardImageAlt = value === siteAlt ? undefined : value
                      o.cardImageAltFor = inheritedCover?.picture
                    })}
                  />
                  <p style={helpStyle}>C’est l’image de la carte sur la page Experiences. Tu peux aussi prendre une photo de la page avec son bouton «&nbsp;Cover&nbsp;» ci-dessous.</p>
                </div>
              </div>

              {/* Titles and descriptions */}
              <div style={blockStyle}>
                <div style={gridStyle}>
                  <Field label="Nom" help="Le titre de la carte et des liens vers cette page.">{text('name')}</Field>
                  <Field label="Description de la carte" help="La phrase sous le nom, sur la page Experiences.">{text('cardTagline', 2)}</Field>
                  <Field label="Titre de la page">{text('h1')}</Field>
                  <Field label="Petit texte au-dessus du titre">{text('badge')}</Field>
                  <div style={{ gridColumn: '1 / -1' }}><Field label="Description sous le titre" help="Un champ laissé vide prend le texte affiché en gris.">{text('heroSubtitle', 4)}</Field></div>
                </div>
              </div>

              {/* Photos */}
              <h2 style={titleStyle}>Photos</h2>
              <div style={blockStyle}>
                <div style={gridStyle}>
                  <Field label="Titre des photos">{text('galleryH2')}</Field>
                  <Field label="Description des photos">{text('gallerySubtitle', 3)}</Field>
                </div>
                {override.galleryPhotos ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '14px' }}>
                    <p style={{ ...helpStyle, margin: 0, flex: '1 1 320px', fontSize: '13px' }}>
                      {photos.length === 0 && albumPhotos.length > 0
                        ? 'Il n’y a plus de photo ici. Si tu enregistres sans en ajouter, la page reprendra celles de l’album.'
                        : 'Cette page a ses propres photos. Les modifier ici ne change rien au portfolio.'}
                    </p>
                    <button onClick={backToAlbum} disabled={galleryBusy} style={smallBtn}>
                      {albumPhotos.length > 0 ? 'Reprendre les photos de l’album' : 'Choisir un album à la place'}
                    </button>
                  </div>
                ) : (
                  <div style={{ marginTop: '14px' }}>
                    <Field label="Album affiché" help="La page montre les 6 premières photos de cet album, et sa cover tant que tu n’en as pas choisi une. Dès que tu modifies une photo ci-dessous, la page garde ses propres photos et le portfolio ne bouge pas.">
                      <select
                        value={exp.coverAlbumSlug ?? ''}
                        onChange={(e) => {
                          const { value } = e.target
                          update((o) => { o.galleryAlbumSlug = value && value !== seed?.galleryAlbumSlug ? value : undefined })
                        }}
                        style={selectStyle}
                      >
                        {isCustom && <option value="">Aucun, j’ajoute mes photos</option>}
                        {exp.coverAlbumSlug && !album && <option value={exp.coverAlbumSlug}>Album introuvable</option>}
                        {content.albums.map((a) => (
                          <option key={a.slug} value={a.slug}>{a.title}{a.hidden ? ' (masqué du portfolio)' : ''}</option>
                        ))}
                      </select>
                    </Field>
                    {exp.coverAlbumSlug && !album && (
                      <p style={{ margin: '8px 0 0', fontSize: '13px', color: 'rgb(190,40,40)' }}>L’album de cette page n’existe plus. Choisis-en un autre ou ajoute des photos ci-dessous.</p>
                    )}
                  </div>
                )}
              </div>
              <ExperiencePhotosGrid
                photos={photos}
                onChange={(next) => update((o) => {
                  // Without an album to fall back on, no photo left means none of its own.
                  o.galleryPhotos = next.length > 0 || albumPhotos.length > 0 ? next : undefined
                })}
                folder={slug}
                defaultAlt={defaultAlt}
                coverSrc={coverSrc}
                onSetCover={(p) => { setCover(p.src, p.original || p.src, p.alt, p.path, p.wide ? p.crop : undefined); flash('Cover définie ✓') }}
                onBusyChange={setGalleryBusy}
              />

              {/* Other texts of the page, in its order */}
              <h2 style={titleStyle}>Autres textes de la page</h2>
              <Fold title="Introduction" summary={count(exp.introParagraphs.length, 'paragraphe', 'paragraphes')}>
                <Field label="Titre">{text('introH2')}</Field>
                <Field label="Texte" help="Sépare les paragraphes par une ligne vide.">
                  <textarea
                    value={(override.introParagraphs ?? seed?.introParagraphs ?? []).join('\n\n')}
                    onChange={(e) => { const { value } = e.target; update((o) => { o.introParagraphs = value.split('\n\n') }) }}
                    placeholder={seed?.introParagraphs.join('\n\n')}
                    rows={7}
                    style={{ ...fieldStyle, resize: 'vertical' }}
                  />
                </Field>
              </Fold>

              <Fold title="Lieux conseillés" summary={count(exp.spots.length, 'lieu', 'lieux')}>
                <Field label="Titre">{text('spotsH2')}</Field>
                <PairListEditor
                  rows={override.spots ?? seed?.spots ?? []}
                  first="title"
                  second="text"
                  firstLabel="Lieu"
                  secondLabel="Description"
                  addLabel="+ Ajouter un lieu"
                  onChange={(rows) => update((o) => { o.spots = rows })}
                />
                {seed && !same(exp.spots, seed.spots) && (
                  <div><button onClick={() => update((o) => { delete o.spots })} style={smallBtn}>Reprendre les lieux d’origine</button></div>
                )}
              </Fold>

              <Fold title="Questions fréquentes" summary={count(exp.faq.length, 'question', 'questions')}>
                <Field label="Titre">{text('faqH2')}</Field>
                <PairListEditor
                  rows={override.faq ?? seed?.faq ?? []}
                  first="question"
                  second="answer"
                  firstLabel="Question"
                  secondLabel="Réponse"
                  addLabel="+ Ajouter une question"
                  onChange={(rows) => update((o) => { o.faq = rows })}
                />
                {seed && !same(exp.faq, seed.faq) && (
                  <div><button onClick={() => update((o) => { delete o.faq })} style={smallBtn}>Reprendre les questions d’origine</button></div>
                )}
              </Fold>

              <Fold title="Google" summary="titre et description dans les résultats">
                <Field label="Titre" help={`Affiché sous la forme : SabShots | ${exp.titleTag}`}>{text('titleTag')}</Field>
                <Field label={<>Description <span style={{ fontWeight: 500, color: exp.metaDescription.length >= 120 && exp.metaDescription.length <= 165 ? 'rgb(22,163,74)' : 'rgb(180,120,20)' }}>({exp.metaDescription.length}/160)</span></>}>
                  {text('metaDescription', 3)}
                </Field>
              </Fold>

              {coverCropOpen && cropFrom && (
                <CropModal
                  src={cropFrom.src}
                  aspect={3 / 2}
                  initial={cropFrom.crop}
                  onCancel={() => setCoverCropOpen(false)}
                  onSave={onCoverCrop}
                />
              )}
            </div>
          </>
        )}
      </main>
    </>
  )
}
