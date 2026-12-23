'use client'

import { useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import type { Area } from 'react-easy-crop'
import AdminHeader from '@/components/admin/AdminHeader'
import CropModal from '@/components/admin/CropModal'
import { AlbumPhotosGrid } from '@/components/admin/AlbumPhotosGrid'
import { useContent } from '@/components/admin/useContent'
import { uploadImage, bakeCrop } from '@/components/admin/upload-image'
import { getExperience } from '@/lib/experiences'
import type { CmsAlbum, CmsContent, CmsExperienceOverride } from '@/lib/cms/types'

const fieldStyle: React.CSSProperties = {
  width: '100%', padding: '11px 13px', borderRadius: '11px',
  border: '1px solid rgb(224,226,232)', fontSize: '14px', fontFamily: 'inherit', background: 'white',
}
const labelStyle: React.CSSProperties = { fontSize: '13px', fontWeight: 600, color: 'rgb(80,84,92)', marginBottom: '6px', display: 'block' }
const blockStyle: React.CSSProperties = { background: 'white', border: '1px solid rgb(236,238,242)', borderRadius: '16px', padding: '16px', marginBottom: '16px' }
const smallBtn: React.CSSProperties = { padding: '9px 15px', borderRadius: '10px', border: '1px solid rgb(224,226,232)', background: 'white', fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: 'rgb(40,44,52)' }

// Keeps content.json minimal: empty fields are dropped, and a fully empty
// override becomes null so the entry disappears from content.experiences.
function cleanOverride(o: CmsExperienceOverride): CmsExperienceOverride | null {
  const next: CmsExperienceOverride = {}
  if (o.galleryAlbumSlug) next.galleryAlbumSlug = o.galleryAlbumSlug
  if (o.cardImage) next.cardImage = o.cardImage
  if (o.cardImagePath) next.cardImagePath = o.cardImagePath
  if (o.cardImageOriginal) next.cardImageOriginal = o.cardImageOriginal
  if (o.cardImageCrop) next.cardImageCrop = o.cardImageCrop
  if (o.cardImageAlt && o.cardImageAlt.trim()) next.cardImageAlt = o.cardImageAlt.trim()
  if (o.ogImage) next.ogImage = o.ogImage
  return Object.keys(next).length > 0 ? next : null
}

export default function ExperienceEditor() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug
  const exp = useMemo(() => (slug ? getExperience(slug) : undefined), [slug])
  const { content, loading, saving, error, notice, save } = useContent()
  const [albums, setAlbums] = useState<CmsAlbum[]>([])
  const [override, setOverride] = useState<CmsExperienceOverride>({})
  const [dirty, setDirty] = useState(false)
  const [msg, setMsg] = useState('')
  const [cardBusy, setCardBusy] = useState(false)
  const [cardCropOpen, setCardCropOpen] = useState(false)
  const [galleryUploading, setGalleryUploading] = useState(false)
  const cardRef = useRef<HTMLInputElement>(null)

  // Editable copies of the loaded content, resynchronized during render when
  // the document changes (initial load, then after each save).
  const [synced, setSynced] = useState<{ content: CmsContent; slug: string } | null>(null)
  if (content && slug && (synced?.content !== content || synced?.slug !== slug)) {
    setSynced({ content, slug })
    setAlbums(structuredClone(content.albums))
    setOverride(structuredClone(content.experiences?.[slug] ?? {}))
  }

  // Effective gallery album: the override wins, then the hardcoded slug.
  const effectiveAlbumSlug = override.galleryAlbumSlug ?? exp?.galleryAlbumSlug
  const effectiveAlbum = effectiveAlbumSlug ? albums.find((a) => a.slug === effectiveAlbumSlug) ?? null : null

  function updateOverride(mut: (o: CmsExperienceOverride) => void) {
    setOverride((prev) => { const n = structuredClone(prev); mut(n); return n })
    setDirty(true)
  }

  function onAlbumChange(next: CmsAlbum) {
    setAlbums((prev) => prev.map((a) => (a.slug === next.slug ? next : a)))
    setDirty(true)
  }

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

  async function persist() {
    if (!content || !slug) return
    const cleaned = cleanOverride(override)
    const experiences: Record<string, CmsExperienceOverride> = { ...(content.experiences ?? {}) }
    if (cleaned) experiences[slug] = cleaned
    else delete experiences[slug]
    const next: CmsContent = {
      ...content,
      albums,
      experiences: Object.keys(experiences).length > 0 ? experiences : undefined,
    }
    const ok = await save(next)
    if (ok) { setDirty(false); setMsg('Enregistré ✓'); setTimeout(() => setMsg(''), 2500) }
  }

  // Card preview: the custom visual, otherwise the same fallback the public
  // pages use (effective album cover, first curated photo, OG image).
  const previewImage = override.cardImage || effectiveAlbum?.cover || exp?.galleryPhotos?.[0]?.src || exp?.ogImage || ''

  return (
    <>
      <AdminHeader />
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '28px 24px 100px' }}>
        <Link href="/admin/experiences" style={{ color: 'rgb(107,114,128)', fontSize: '14px', textDecoration: 'none' }}>← Toutes les expériences</Link>

        {loading ? (
          <p style={{ color: 'rgb(107,114,128)', marginTop: '24px' }}>Chargement…</p>
        ) : !content ? (
          <p style={{ color: 'rgb(190,40,40)', marginTop: '24px' }}>Contenu indisponible. Recharge la page.</p>
        ) : !exp || !slug ? (
          <p style={{ color: 'rgb(190,40,40)', marginTop: '24px' }}>Expérience introuvable.</p>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', margin: '12px 0 22px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>{exp.name}</h1>
              <Link href={`/experiences/${slug}`} target="_blank" style={{ fontSize: '13px', color: 'rgb(107,114,128)' }}>
                Voir la page ↗
              </Link>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
                {msg && <span style={{ color: 'rgb(22,163,74)', fontSize: '14px', fontWeight: 600 }}>{msg}</span>}
                {notice && <span style={{ color: 'rgb(180,120,20)', fontSize: '14px' }}>{notice}</span>}
                {error && <span style={{ color: 'rgb(220,38,38)', fontSize: '13px' }}>{error}</span>}
                <button onClick={persist} disabled={!dirty || saving} style={{ padding: '10px 18px', borderRadius: '11px', border: 'none', fontSize: '14px', fontWeight: 600, background: dirty && !saving ? 'rgb(37,211,102)' : 'rgb(220,222,228)', color: dirty && !saving ? 'white' : 'rgb(140,144,152)', cursor: dirty && !saving ? 'pointer' : 'default' }}>
                  {saving ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </div>

            {/* Card image (3:2) */}
            <div style={{ ...blockStyle, display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', width: '220px', aspectRatio: '3 / 2', borderRadius: '12px', overflow: 'hidden', background: 'rgb(232,234,239)', flexShrink: 0 }}>
                {previewImage ? (
                  <Image src={previewImage} alt={override.cardImageAlt || exp.name} fill style={{ objectFit: 'cover' }} sizes="220px" />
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

            {/* Gallery album */}
            <div style={blockStyle}>
              <label style={labelStyle}>Album de la galerie</label>
              <select
                value={effectiveAlbumSlug ?? ''}
                disabled={galleryUploading}
                onChange={(e) => updateOverride((o) => {
                  const v = e.target.value
                  o.galleryAlbumSlug = v && v !== exp.galleryAlbumSlug ? v : undefined
                })}
                style={{ ...fieldStyle, maxWidth: '380px', cursor: galleryUploading ? 'wait' : 'pointer' }}
              >
                {!effectiveAlbum && effectiveAlbumSlug && (
                  <option value={effectiveAlbumSlug}>{effectiveAlbumSlug} (introuvable)</option>
                )}
                {!effectiveAlbumSlug && <option value="">Choisis un album</option>}
                {albums.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.title}{a.hidden ? ' (masqué)' : ''}
                  </option>
                ))}
              </select>
              <p style={{ margin: '10px 0 0', fontSize: '12px', color: 'rgb(107,114,128)' }}>
                Les 6 premières photos de cet album défilent dans la galerie de la page. Sa cover sert aussi de visuel de carte par défaut.
              </p>
              {effectiveAlbumSlug && !effectiveAlbum && (
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: 'rgb(190,40,40)' }}>
                  Aucun album ne correspond à « {effectiveAlbumSlug} ». La page utilise ses photos d’origine en attendant que tu choisisses un album.
                </p>
              )}
              {effectiveAlbum && !effectiveAlbum.hidden && (
                <div style={{ marginTop: '12px', background: 'rgb(254,243,199)', border: '1px solid rgb(252,211,77)', color: 'rgb(120,53,15)', borderRadius: '12px', padding: '10px 14px', fontSize: '13px' }}>
                  Cet album est aussi visible dans le portfolio public. Les photos que tu modifies ici changent aussi sur la page Portfolio.
                </div>
              )}
            </div>

            {/* Gallery photos */}
            <h2 style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.01em', margin: '24px 0 14px' }}>Photos de la galerie</h2>
            {effectiveAlbum ? (
              <AlbumPhotosGrid key={effectiveAlbum.slug} album={effectiveAlbum} onChange={onAlbumChange} folder={effectiveAlbum.slug} onUploadingChange={setGalleryUploading} />
            ) : (
              <p style={{ color: 'rgb(107,114,128)' }}>Choisis un album ci-dessus pour gérer les photos de la galerie.</p>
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
