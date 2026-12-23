'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import AdminHeader from '@/components/admin/AdminHeader'
import { useContent, slugify } from '@/components/admin/useContent'
import { mergeExperience, hasCustomGallery } from '@/lib/experience-merge'
import { EXPERIENCES, type Experience } from '@/lib/experiences'
import type { CmsContent, CmsExperienceOverride } from '@/lib/cms/types'

interface EffectiveEntry {
  exp: Experience // merged: seed + override, or synthetic for admin-created ones
  override: CmsExperienceOverride | undefined
  isCustom: boolean
}

// Effective experiences shown in the admin: the seed pages merged with their
// overrides, then the admin-created ones in insertion order (same order as the
// public /experiences page).
function effectiveList(content: CmsContent): EffectiveEntry[] {
  const overrides = content.experiences ?? {}
  const seedSlugs = new Set(EXPERIENCES.map((e) => e.slug))
  const list: EffectiveEntry[] = []
  for (const seed of EXPERIENCES) {
    const merged = mergeExperience(seed, overrides[seed.slug], seed.slug)
    if (merged) list.push({ exp: merged, override: overrides[seed.slug], isCustom: false })
  }
  for (const [slug, override] of Object.entries(overrides)) {
    if (seedSlugs.has(slug)) continue
    const merged = mergeExperience(undefined, override, slug)
    if (merged) list.push({ exp: merged, override, isCustom: true })
  }
  return list
}

// Effective card visual of an experience, same chain as the public pages:
// override.cardImage, then the effective album cover, then the first gallery
// photo (page-specific or hardcoded), then the OG image.
function cardMedia(exp: Experience, override: CmsExperienceOverride | undefined, content: CmsContent): { image: string; alt: string } {
  const album = exp.galleryAlbumSlug ? content.albums.find((a) => a.slug === exp.galleryAlbumSlug) : undefined
  return {
    image: override?.cardImage || album?.cover || exp.galleryPhotos?.[0]?.src || exp.ogImage,
    alt: override?.cardImageAlt || (album?.cover ? album.coverAlt : exp.galleryPhotos?.[0]?.alt) || exp.h1,
  }
}

function ExperienceCard({ entry, content, onDelete }: {
  entry: EffectiveEntry
  content: CmsContent
  onDelete: (slug: string, name: string) => void
}) {
  const { exp, override, isCustom } = entry
  const albumSlug = exp.galleryAlbumSlug
  const album = albumSlug ? content.albums.find((a) => a.slug === albumSlug) : undefined
  const media = cardMedia(exp, override, content)
  const customGallery = hasCustomGallery(override)
  const customCount = override?.galleryPhotos?.length ?? 0

  return (
    <div
      style={{
        position: 'relative', background: 'white', border: '1px solid rgb(236,238,242)',
        borderRadius: '18px', overflow: 'hidden', boxShadow: '0 10px 26px -22px rgba(0,0,0,0.3)',
      }}
    >
      <Link href={`/admin/experiences/${exp.slug}`} style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
        <div style={{ position: 'relative', aspectRatio: '3 / 2', background: 'rgb(232,234,239)' }}>
          {media.image ? (
            <Image src={media.image} alt={media.alt} fill style={{ objectFit: 'cover' }} sizes="360px" />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'rgb(150,154,162)', fontSize: '13px' }}>
              Pas encore de visuel
            </div>
          )}
          {override?.cardImage && (
            <span style={{ position: 'absolute', top: '8px', left: '8px', background: 'rgb(37,211,102)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '7px' }}>
              Visuel personnalisé
            </span>
          )}
          {isCustom && (
            <span style={{ position: 'absolute', top: '46px', right: '8px', background: 'rgb(17,17,19)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '7px' }}>
              Personnalisée
            </span>
          )}
        </div>
        <div style={{ padding: '14px 16px' }}>
          <div style={{ fontWeight: 600, fontSize: '16px', letterSpacing: '-0.01em' }}>{exp.name}</div>
          <div style={{ color: 'rgb(107,114,128)', fontSize: '13px', marginTop: '4px' }}>
            {customGallery ? (
              <>Galerie personnalisée ({customCount} photo{customCount > 1 ? 's' : ''})</>
            ) : album ? (
              <>
                Album lié : {album.title}
                <span style={{ marginLeft: '6px', fontSize: '11px', fontWeight: 600, color: album.hidden ? 'rgb(107,114,128)' : 'rgb(180,120,20)', background: album.hidden ? 'rgb(240,242,246)' : 'rgb(254,243,199)', borderRadius: '99px', padding: '2px 8px', verticalAlign: 'middle' }}>
                  {album.hidden ? 'masqué' : 'aussi dans le portfolio'}
                </span>
              </>
            ) : albumSlug ? (
              <span style={{ color: 'rgb(190,40,40)' }}>Album lié introuvable ({albumSlug})</span>
            ) : (
              'Aucun album lié'
            )}
          </div>
        </div>
      </Link>

      {isCustom && (
        <button
          onClick={() => onDelete(exp.slug, exp.name)}
          style={{
            position: 'absolute', top: '10px', right: '10px', zIndex: 5,
            padding: '6px 10px', borderRadius: '9px', border: 'none',
            background: 'rgba(255,255,255,0.92)', color: 'rgb(190,40,40)',
            fontSize: '12px', fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
          }}
        >
          Suppr.
        </button>
      )}
    </div>
  )
}

export default function AdminExperiencesList() {
  const router = useRouter()
  const { content, loading, saving, error, notice, save } = useContent()
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [msg, setMsg] = useState('')

  async function createExperience() {
    if (!content || saving) return
    const name = newName.trim()
    if (!name) return
    const taken = new Set([...EXPERIENCES.map((e) => e.slug), ...Object.keys(content.experiences ?? {})])
    let slug = slugify(name) || 'experience'
    if (taken.has(slug)) {
      let n = 2
      while (taken.has(`${slug}-${n}`)) n++
      slug = `${slug}-${n}`
    }
    const experiences: Record<string, CmsExperienceOverride> = {
      ...(content.experiences ?? {}),
      [slug]: { custom: true, name },
    }
    const next: CmsContent = { ...content, experiences }
    const ok = await save(next)
    if (ok) router.push(`/admin/experiences/${slug}`)
  }

  async function deleteExperience(slug: string, name: string) {
    if (!content || saving) return
    const confirmed = window.confirm(
      `Supprimer « ${name} » ? La page /experiences/${slug} disparaîtra du site. Les photos déjà envoyées restent dans la médiathèque.`
    )
    if (!confirmed) return
    const experiences: Record<string, CmsExperienceOverride> = { ...(content.experiences ?? {}) }
    delete experiences[slug]
    const next: CmsContent = {
      ...content,
      experiences: Object.keys(experiences).length > 0 ? experiences : undefined,
    }
    const ok = await save(next)
    if (ok) {
      setMsg('Expérience supprimée ✓')
      setTimeout(() => setMsg(''), 2500)
    }
  }

  const entries = content ? effectiveList(content) : []

  return (
    <>
      <AdminHeader />
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 24px 90px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>Expériences</h1>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
            {saving && <span style={{ color: 'rgb(107,114,128)', fontSize: '14px' }}>Enregistrement…</span>}
            {msg && <span style={{ color: 'rgb(22,163,74)', fontSize: '14px', fontWeight: 600 }}>{msg}</span>}
            {notice && <span style={{ color: 'rgb(180,120,20)', fontSize: '14px' }}>{notice}</span>}
            {error && <span style={{ color: 'rgb(220,38,38)', fontSize: '14px' }}>{error}</span>}
          </div>
        </div>
        <p style={{ color: 'rgb(107,114,128)', margin: '0 0 26px' }}>
          Clique une expérience pour modifier ses textes, son image de carte et sa galerie. Tu peux aussi créer une nouvelle page.
        </p>

        {loading ? (
          <p style={{ color: 'rgb(107,114,128)' }}>Chargement…</p>
        ) : !content ? (
          <p style={{ color: 'rgb(190,40,40)' }}>Contenu indisponible. Recharge la page.</p>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
              {entries.map((entry) => (
                <ExperienceCard key={entry.exp.slug} entry={entry} content={content} onDelete={deleteExperience} />
              ))}
            </div>

            <div style={{ marginTop: '28px' }}>
              {adding ? (
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') createExperience() }}
                    placeholder="Nom de la nouvelle expérience, par exemple Pont Alexandre III"
                    style={{ padding: '11px 14px', borderRadius: '11px', border: '1px solid rgb(224,226,232)', fontSize: '15px', fontFamily: 'inherit', minWidth: '300px' }}
                  />
                  <button onClick={createExperience} disabled={saving || !newName.trim()} style={{ padding: '11px 18px', borderRadius: '11px', border: 'none', background: 'rgb(17,17,19)', color: 'white', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}>
                    Créer et éditer
                  </button>
                  <button onClick={() => { setAdding(false); setNewName('') }} style={{ padding: '11px 14px', borderRadius: '11px', border: '1px solid rgb(224,226,232)', background: 'white', fontSize: '14px', cursor: 'pointer' }}>
                    Annuler
                  </button>
                </div>
              ) : (
                <button onClick={() => setAdding(true)} style={{ padding: '12px 20px', borderRadius: '12px', border: '1.5px dashed rgb(200,204,212)', background: 'white', color: 'rgb(60,64,72)', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
                  + Ajouter une expérience
                </button>
              )}
            </div>
          </>
        )}
      </main>
    </>
  )
}
