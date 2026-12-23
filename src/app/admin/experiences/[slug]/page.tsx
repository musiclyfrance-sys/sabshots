'use client'

import { useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import type { Area } from 'react-easy-crop'
import AdminHeader from '@/components/admin/AdminHeader'
import CropModal from '@/components/admin/CropModal'
import { ExperiencePhotosGrid } from '@/components/admin/ExperiencePhotosGrid'
import { useContent } from '@/components/admin/useContent'
import { uploadImage, bakeCrop } from '@/components/admin/upload-image'
import { getExperience, type Experience } from '@/lib/experiences'
import { mergeExperience, hasCustomGallery } from '@/lib/experience-merge'
import type { CmsContent, CmsExperienceOverride, CmsPhoto } from '@/lib/cms/types'

function uid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'p-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}

const fieldStyle: React.CSSProperties = {
  width: '100%', padding: '11px 13px', borderRadius: '11px',
  border: '1px solid rgb(224,226,232)', fontSize: '14px', fontFamily: 'inherit', background: 'white',
}
const labelStyle: React.CSSProperties = { fontSize: '13px', fontWeight: 600, color: 'rgb(80,84,92)', marginBottom: '6px', display: 'block' }
const helpStyle: React.CSSProperties = { margin: '6px 0 0', fontSize: '12px', color: 'rgb(107,114,128)' }
const blockStyle: React.CSSProperties = { background: 'white', border: '1px solid rgb(236,238,242)', borderRadius: '16px', padding: '16px', marginBottom: '16px' }
const smallBtn: React.CSSProperties = { padding: '9px 15px', borderRadius: '10px', border: '1px solid rgb(224,226,232)', background: 'white', fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: 'rgb(40,44,52)' }
const blackBtn: React.CSSProperties = { padding: '12px 20px', borderRadius: '12px', border: 'none', background: 'rgb(17,17,19)', color: 'white', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// The intro textarea separates paragraphs with a blank line.
function parseParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
}

type TextKey = 'name' | 'badge' | 'h1' | 'heroSubtitle' | 'cardTagline' | 'titleTag' | 'metaDescription' | 'introH2' | 'galleryH2' | 'gallerySubtitle'

// Keeps content.json minimal: text fields are trimmed and dropped when empty or
// identical to the hardcoded seed value, the page-specific gallery is dropped
// when empty, and a fully empty override becomes null so the entry disappears
// from content.experiences. An admin-created experience (no seed) keeps every
// non-empty field and is NEVER dropped, because the record entry IS its page:
// at least { custom: true, name } always remains.
function cleanOverride(o: CmsExperienceOverride, seed: Experience | undefined): CmsExperienceOverride | null {
  const next: CmsExperienceOverride = {}
  const isCustom = !seed
  if (isCustom) next.custom = true
  const text = (key: TextKey, seedValue: string | undefined) => {
    const v = o[key]?.trim()
    if (v && v !== seedValue) next[key] = v
  }
  text('name', seed?.name)
  text('badge', seed?.badge)
  text('h1', seed?.h1)
  text('heroSubtitle', seed?.heroSubtitle)
  text('cardTagline', seed?.cardTagline)
  text('titleTag', seed?.titleTag)
  text('metaDescription', seed?.metaDescription)
  text('introH2', seed?.introH2)
  text('galleryH2', seed?.galleryH2)
  text('gallerySubtitle', seed?.gallerySubtitle)
  if (o.introParagraphs?.length && !same(o.introParagraphs, seed?.introParagraphs)) {
    next.introParagraphs = o.introParagraphs
  }
  if (o.galleryAlbumSlug) next.galleryAlbumSlug = o.galleryAlbumSlug
  if (o.galleryPhotos && o.galleryPhotos.length > 0) next.galleryPhotos = o.galleryPhotos
  if (o.cardImage) next.cardImage = o.cardImage
  if (o.cardImagePath) next.cardImagePath = o.cardImagePath
  if (o.cardImageOriginal) next.cardImageOriginal = o.cardImageOriginal
  if (o.cardImageCrop) next.cardImageCrop = o.cardImageCrop
  if (o.cardImageAlt && o.cardImageAlt.trim()) next.cardImageAlt = o.cardImageAlt.trim()
  if (o.ogImage) next.ogImage = o.ogImage
  if (isCustom) return next
  return Object.keys(next).length > 0 ? next : null
}

function FieldBox({ label, help, fullWidth, children }: {
  label: string
  help?: string
  fullWidth?: boolean
  children: React.ReactNode
}) {
  return (
    <div style={fullWidth ? { gridColumn: '1 / -1' } : undefined}>
      <label style={labelStyle}>{label}</label>
      {children}
      {help ? <p style={helpStyle}>{help}</p> : null}
    </div>
  )
}

export default function ExperienceEditor() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug
  const seed = useMemo(() => (slug ? getExperience(slug) : undefined), [slug])
  const { content, loading, saving, error, notice, save } = useContent()
  const [override, setOverride] = useState<CmsExperienceOverride>({})
  const [introText, setIntroText] = useState('')
  const [dirty, setDirty] = useState(false)
  const [msg, setMsg] = useState('')
  const [cardBusy, setCardBusy] = useState(false)
  const [cardCropOpen, setCardCropOpen] = useState(false)
  const [galleryBusy, setGalleryBusy] = useState(false)
  const cardRef = useRef<HTMLInputElement>(null)

  // Editable copy of the loaded override, resynchronized during render when the
  // document changes (initial load, then after each save).
  const [synced, setSynced] = useState<{ content: CmsContent; slug: string } | null>(null)
  if (content && slug && (synced?.content !== content || synced?.slug !== slug)) {
    setSynced({ content, slug })
    const stored = structuredClone(content.experiences?.[slug] ?? {})
    setOverride(stored)
    setIntroText((stored.introParagraphs ?? seed?.introParagraphs ?? []).join('\n\n'))
  }

  const isCustom = !seed
  const known = !!seed || !!(slug && content?.experiences?.[slug]?.custom)

  // Effective experience shown in every field (seed merged with the local
  // override); null only while a custom experience has its name cleared.
  const eff = useMemo(() => (slug ? mergeExperience(seed, override, slug) : null), [seed, override, slug])
  const effName = eff?.name || override.name?.trim() || seed?.name || ''

  const albums = content?.albums ?? []
  // The linked album (independent of the gallery mode): select value, source of
  // the "customize" copy, and card-cover fallback while no custom gallery exists.
  const linkedAlbumSlug = override.galleryAlbumSlug ?? seed?.galleryAlbumSlug
  const linkedAlbum = linkedAlbumSlug ? albums.find((a) => a.slug === linkedAlbumSlug) ?? null : null
  // UI mode: the override carries a page-specific gallery (possibly still empty).
  const customMode = override.galleryPhotos !== undefined
  const customCount = override.galleryPhotos?.length ?? 0

  function updateOverride(mut: (o: CmsExperienceOverride) => void) {
    setOverride((prev) => { const n = structuredClone(prev); mut(n); return n })
    setDirty(true)
  }

  function setText(key: TextKey, value: string) {
    updateOverride((o) => { o[key] = value })
  }

  // Shown value of a text field: the override once touched, the seed otherwise.
  const fieldValue = (ov: string | undefined, seedValue: string | undefined) => ov ?? seedValue ?? ''

  async function onCard(files: FileList | null) {
    if (!files || !files[0]) return
    setCardBusy(true)
    try {
      const res = await uploadImage(files[0], 'experiences')
      updateOverride((o) => { o.cardImage = res.url; o.cardImageOriginal = res.url; o.cardImagePath = res.path; o.cardImageCrop = undefined })
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setCardBusy(false)
      if (cardRef.current) cardRef.current.value = ''
    }
  }

  function resetCardImage() {
    updateOverride((o) => {
      o.cardImage = undefined
      o.cardImagePath = undefined
      o.cardImageOriginal = undefined
      o.cardImageCrop = undefined
      o.cardImageAlt = undefined
    })
  }

  // Copies the first six photos of the linked album into a page-specific
  // gallery (fresh ids, same sources), so crops here never touch the portfolio.
  function personalizeGallery() {
    const source = linkedAlbum ? linkedAlbum.photos.slice(0, 6) : []
    const photos: CmsPhoto[] = source.map((p) => ({
      id: uid(), src: p.src, path: p.path, alt: p.alt, wide: p.wide,
      original: p.original, crop: p.crop, width: p.width, height: p.height,
    }))
    updateOverride((o) => { o.galleryPhotos = photos })
  }

  function revertToAlbum() {
    const confirmed = window.confirm(
      'Tu vas abandonner la galerie personnalisée de cette page et revenir aux photos de l’album lié. Les photos déjà envoyées restent dans la médiathèque. Continuer ?'
    )
    if (!confirmed) return
    updateOverride((o) => { delete o.galleryPhotos })
  }

  async function persist() {
    if (!content || !slug) return
    if (isCustom && !override.name?.trim()) {
      setMsg('Le nom est obligatoire. Renseigne-le avant d’enregistrer.')
      setTimeout(() => setMsg(''), 4000)
      return
    }
    const cleaned = cleanOverride({ ...override, introParagraphs: parseParagraphs(introText) }, seed)
    const experiences: Record<string, CmsExperienceOverride> = { ...(content.experiences ?? {}) }
    if (cleaned) experiences[slug] = cleaned
    else delete experiences[slug]
    const next: CmsContent = {
      ...content,
      experiences: Object.keys(experiences).length > 0 ? experiences : undefined,
    }
    const ok = await save(next)
    if (ok) { setDirty(false); setMsg('Enregistré ✓'); setTimeout(() => setMsg(''), 2500) }
  }

  // Card preview: the custom visual, otherwise the same fallback the public
  // pages use (effective album cover, first gallery photo, OG image).
  const cardAlbum = hasCustomGallery(override) ? null : linkedAlbum
  const previewImage = override.cardImage || cardAlbum?.cover || eff?.galleryPhotos?.[0]?.src || eff?.ogImage || ''

  const nameMissing = isCustom && !override.name?.trim()

  return (
    <>
      <AdminHeader />
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '28px 24px 100px' }}>
        <Link href="/admin/experiences" style={{ color: 'rgb(107,114,128)', fontSize: '14px', textDecoration: 'none' }}>← Toutes les expériences</Link>

        {loading ? (
          <p style={{ color: 'rgb(107,114,128)', marginTop: '24px' }}>Chargement…</p>
        ) : !content ? (
          <p style={{ color: 'rgb(190,40,40)', marginTop: '24px' }}>Contenu indisponible. Recharge la page.</p>
        ) : !slug || !known ? (
          <p style={{ color: 'rgb(190,40,40)', marginTop: '24px' }}>Expérience introuvable.</p>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', margin: '12px 0 22px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>{effName || 'Sans titre'}</h1>
              {isCustom && (
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'white', background: 'rgb(17,17,19)', borderRadius: '99px', padding: '4px 10px' }}>
                  Personnalisée
                </span>
              )}
              <Link href={`/experiences/${slug}`} target="_blank" style={{ fontSize: '13px', color: 'rgb(107,114,128)' }}>
                Voir la page ↗
              </Link>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
                {msg && <span style={{ color: msg.includes('✓') ? 'rgb(22,163,74)' : 'rgb(220,38,38)', fontSize: '14px', fontWeight: 600 }}>{msg}</span>}
                {notice && <span style={{ color: 'rgb(180,120,20)', fontSize: '14px' }}>{notice}</span>}
                {error && <span style={{ color: 'rgb(220,38,38)', fontSize: '13px' }}>{error}</span>}
                <button onClick={persist} disabled={!dirty || saving || galleryBusy} style={{ padding: '10px 18px', borderRadius: '11px', border: 'none', fontSize: '14px', fontWeight: 600, background: dirty && !saving && !galleryBusy ? 'rgb(37,211,102)' : 'rgb(220,222,228)', color: dirty && !saving && !galleryBusy ? 'white' : 'rgb(140,144,152)', cursor: dirty && !saving && !galleryBusy ? 'pointer' : 'default' }}>
                  {saving ? 'Enregistrement…' : galleryBusy ? 'Upload en cours…' : 'Enregistrer'}
                </button>
              </div>
            </div>

            {/* Card image (3:2) */}
            <div style={{ ...blockStyle, display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', width: '220px', aspectRatio: '3 / 2', borderRadius: '12px', overflow: 'hidden', background: 'rgb(232,234,239)', flexShrink: 0 }}>
                {previewImage ? (
                  <Image src={previewImage} alt={override.cardImageAlt || effName || 'Expérience'} fill style={{ objectFit: 'cover' }} sizes="220px" />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'rgb(150,154,162)', fontSize: '13px' }}>Aucun visuel</div>
                )}
                <span style={{ position: 'absolute', bottom: '6px', left: '6px', background: override.cardImage ? 'rgb(37,211,102)' : 'rgba(17,17,19,0.72)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '3px 7px', borderRadius: '7px' }}>
                  {override.cardImage ? 'Visuel personnalisé' : 'Cover de l’album'}
                </span>
              </div>
              <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                <label style={labelStyle}>Image de la carte (3:2)</label>
                <input ref={cardRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => onCard(e.target.files)} />
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button onClick={() => cardRef.current?.click()} disabled={cardBusy} style={smallBtn}>
                    {cardBusy ? 'Upload…' : 'Changer l’image de la carte'}
                  </button>
                  <button onClick={() => setCardCropOpen(true)} disabled={!override.cardImage} style={{ ...smallBtn, cursor: override.cardImage ? 'pointer' : 'default', color: override.cardImage ? 'rgb(40,44,52)' : 'rgb(170,174,182)' }}>
                    Recadrer (3:2)
                  </button>
                  <button onClick={resetCardImage} disabled={!override.cardImage} style={{ ...smallBtn, cursor: override.cardImage ? 'pointer' : 'default', color: override.cardImage ? 'rgb(190,40,40)' : 'rgb(170,174,182)' }}>
                    Revenir à la cover de l’album
                  </button>
                </div>
                <input value={override.cardImageAlt || ''} onChange={(e) => updateOverride((o) => { o.cardImageAlt = e.target.value })} placeholder="Alt de la carte (SEO)" style={{ ...fieldStyle, marginTop: '8px', fontSize: '12px', padding: '8px 10px' }} />
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'rgb(107,114,128)', maxWidth: '420px' }}>
                  Cette image s’affiche sur la carte de la page Expériences, dans le bloc More Experiences et en image de partage. Sans visuel personnalisé, c’est la cover de l’album lié qui s’affiche.
                </p>
              </div>
            </div>

            {/* Page texts */}
            <div style={{ ...blockStyle, padding: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.01em', margin: 0 }}>Textes de la page</h2>
                <span style={{ fontSize: '12px', color: 'rgb(107,114,128)' }}>
                  {isCustom
                    ? 'Le nom est obligatoire. Les champs laissés vides reçoivent un texte construit automatiquement depuis le nom.'
                    : 'Vide un champ pour revenir au texte d’origine.'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: '14px' }}>
                <FieldBox label="Nom" help="Le nom court, affiché sur les cartes et dans More Experiences.">
                  <input
                    value={fieldValue(override.name, seed?.name)}
                    onChange={(e) => setText('name', e.target.value)}
                    style={{ ...fieldStyle, ...(nameMissing ? { border: '1px solid rgb(220,38,38)' } : {}) }}
                  />
                </FieldBox>
                <FieldBox label="Titre de la page (H1)">
                  <input value={fieldValue(override.h1, seed?.h1)} onChange={(e) => setText('h1', e.target.value)} style={fieldStyle} />
                </FieldBox>
                <FieldBox label="Badge">
                  <input value={fieldValue(override.badge, seed?.badge)} onChange={(e) => setText('badge', e.target.value)} style={fieldStyle} />
                </FieldBox>
                <FieldBox label="Sous-titre du héros">
                  <textarea value={fieldValue(override.heroSubtitle, seed?.heroSubtitle)} onChange={(e) => setText('heroSubtitle', e.target.value)} rows={2} style={{ ...fieldStyle, resize: 'vertical' }} />
                </FieldBox>
                <FieldBox label="Description de la carte" help="Le texte sous le nom sur la page Expériences.">
                  <textarea value={fieldValue(override.cardTagline, seed?.cardTagline)} onChange={(e) => setText('cardTagline', e.target.value)} rows={2} style={{ ...fieldStyle, resize: 'vertical' }} />
                </FieldBox>
                <FieldBox label="Titre de l’intro">
                  <input value={fieldValue(override.introH2, seed?.introH2)} onChange={(e) => setText('introH2', e.target.value)} style={fieldStyle} />
                </FieldBox>
                <FieldBox label="Texte de l’intro" help="Sépare les paragraphes par une ligne vide." fullWidth>
                  <textarea value={introText} onChange={(e) => { setIntroText(e.target.value); setDirty(true) }} rows={5} style={{ ...fieldStyle, resize: 'vertical' }} />
                </FieldBox>
                <FieldBox label="Titre de la galerie">
                  <input value={fieldValue(override.galleryH2, seed?.galleryH2)} onChange={(e) => setText('galleryH2', e.target.value)} style={fieldStyle} />
                </FieldBox>
                <FieldBox label="Sous-titre de la galerie">
                  <textarea value={fieldValue(override.gallerySubtitle, seed?.gallerySubtitle)} onChange={(e) => setText('gallerySubtitle', e.target.value)} rows={2} style={{ ...fieldStyle, resize: 'vertical' }} />
                </FieldBox>
                <FieldBox label="Titre SEO" help="Affiché dans Google comme SabShots | ton titre.">
                  <input value={fieldValue(override.titleTag, seed?.titleTag)} onChange={(e) => setText('titleTag', e.target.value)} style={fieldStyle} />
                </FieldBox>
                <FieldBox label="Meta description">
                  <textarea value={fieldValue(override.metaDescription, seed?.metaDescription)} onChange={(e) => setText('metaDescription', e.target.value)} rows={2} style={{ ...fieldStyle, resize: 'vertical' }} />
                </FieldBox>
              </div>
            </div>

            {/* Gallery */}
            <h2 style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.01em', margin: '24px 0 14px' }}>Galerie</h2>
            {customMode ? (
              <>
                <div style={{ ...blockStyle, display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '13px', color: 'rgb(40,44,52)' }}>
                    Galerie personnalisée de cette page ({customCount} photo{customCount > 1 ? 's' : ''}). Les recadrages ici ne touchent pas le portfolio.
                  </span>
                  <button onClick={revertToAlbum} disabled={galleryBusy || saving} style={{ ...smallBtn, marginLeft: 'auto', cursor: galleryBusy || saving ? 'default' : 'pointer', opacity: galleryBusy || saving ? 0.6 : 1 }}>
                    Revenir à l’album lié
                  </button>
                </div>
                <ExperiencePhotosGrid
                  photos={override.galleryPhotos ?? []}
                  onChange={(photos) => updateOverride((o) => { o.galleryPhotos = photos })}
                  folder={`experiences/${slug}`}
                  defaultAlt={effName ? `${effName} photoshoot in Paris by SabShots` : 'Photoshoot in Paris by SabShots'}
                  locked={saving}
                  onBusyChange={setGalleryBusy}
                />
              </>
            ) : (
              <div style={blockStyle}>
                <label style={labelStyle}>Album de la galerie</label>
                <select
                  value={linkedAlbumSlug ?? ''}
                  onChange={(e) => updateOverride((o) => {
                    const v = e.target.value
                    o.galleryAlbumSlug = v && v !== seed?.galleryAlbumSlug ? v : undefined
                  })}
                  style={{ ...fieldStyle, maxWidth: '380px', cursor: 'pointer' }}
                >
                  {!linkedAlbum && linkedAlbumSlug && (
                    <option value={linkedAlbumSlug}>{linkedAlbumSlug} (introuvable)</option>
                  )}
                  {!linkedAlbumSlug && <option value="">Choisis un album</option>}
                  {albums.map((a) => (
                    <option key={a.slug} value={a.slug}>
                      {a.title}{a.hidden ? ' (masqué)' : ''}
                    </option>
                  ))}
                </select>
                <p style={helpStyle}>
                  Les 6 premières photos de cet album défilent dans la galerie de la page. Sa cover sert aussi de visuel de carte par défaut.
                </p>
                {linkedAlbumSlug && !linkedAlbum && (
                  <p style={{ margin: '10px 0 0', fontSize: '13px', color: 'rgb(190,40,40)' }}>
                    Aucun album ne correspond à « {linkedAlbumSlug} ». Choisis un album dans la liste, ou personnalise les photos de cette page.
                  </p>
                )}

                {linkedAlbum && linkedAlbum.photos.length > 0 ? (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 130px), 1fr))', gap: '10px', marginTop: '14px' }}>
                      {linkedAlbum.photos.slice(0, 6).map((p) => (
                        <div key={p.id} style={{ position: 'relative', aspectRatio: '3 / 2', borderRadius: '10px', overflow: 'hidden', background: 'rgb(232,234,239)' }}>
                          <Image src={p.src} alt={p.alt} fill style={{ objectFit: 'cover' }} sizes="150px" />
                        </div>
                      ))}
                    </div>
                    <p style={helpStyle}>
                      Ces photos viennent de l’album {linkedAlbum.title}. La page affiche ses 6 premières photos.
                    </p>
                  </>
                ) : (
                  <p style={{ margin: '14px 0 0', fontSize: '13px', color: 'rgb(107,114,128)' }}>
                    {linkedAlbum
                      ? 'L’album lié ne contient encore aucune photo.'
                      : 'Aucun album n’est lié à cette page pour le moment.'} Tu peux personnaliser les photos de cette page ci-dessous.
                  </p>
                )}

                <div style={{ marginTop: '16px' }}>
                  <button onClick={personalizeGallery} disabled={saving} style={{ ...blackBtn, cursor: saving ? 'default' : 'pointer', opacity: saving ? 0.6 : 1 }}>
                    Personnaliser les photos de cette page
                  </button>
                  <p style={helpStyle}>
                    Crée une galerie propre à cette page à partir des photos de l’album. Tu pourras ensuite les recadrer au format 3:2, les réordonner ou en ajouter, sans toucher au portfolio.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {cardCropOpen && override.cardImage && (
        <CropModal
          src={override.cardImageOriginal || override.cardImage}
          aspect={3 / 2}
          initial={override.cardImageCrop as Area | undefined}
          onCancel={() => setCardCropOpen(false)}
          onSave={async (percent, pixels) => {
            const source = override.cardImageOriginal || override.cardImage
            if (!source) return
            const { url } = await bakeCrop(source, pixels)
            updateOverride((o) => { o.cardImage = url; o.cardImageCrop = percent; if (!o.cardImageOriginal) o.cardImageOriginal = source })
            setCardCropOpen(false)
          }}
        />
      )}
    </>
  )
}
