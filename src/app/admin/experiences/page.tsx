'use client'

import Link from 'next/link'
import Image from 'next/image'
import AdminHeader from '@/components/admin/AdminHeader'
import { useContent } from '@/components/admin/useContent'
import { EXPERIENCES, type Experience } from '@/lib/experiences'
import type { CmsContent } from '@/lib/cms/types'

// Effective card visual of an experience, same chain as the public pages:
// override.cardImage, then the effective album cover, then the hardcoded photo.
function cardMedia(exp: Experience, content: CmsContent): { image: string; alt: string } {
  const override = content.experiences?.[exp.slug]
  const albumSlug = override?.galleryAlbumSlug ?? exp.galleryAlbumSlug
  const album = albumSlug ? content.albums.find((a) => a.slug === albumSlug) : undefined
  return {
    image: override?.cardImage || album?.cover || exp.galleryPhotos?.[0]?.src || exp.ogImage,
    alt: override?.cardImageAlt || (album?.cover ? album.coverAlt : exp.galleryPhotos?.[0]?.alt) || exp.h1,
  }
}

function ExperienceCard({ exp, content }: { exp: Experience; content: CmsContent }) {
  const override = content.experiences?.[exp.slug]
  const albumSlug = override?.galleryAlbumSlug ?? exp.galleryAlbumSlug
  const album = albumSlug ? content.albums.find((a) => a.slug === albumSlug) : undefined
  const media = cardMedia(exp, content)

  return (
    <Link
      href={`/admin/experiences/${exp.slug}`}
      style={{
        display: 'block', color: 'inherit', textDecoration: 'none',
        background: 'white', border: '1px solid rgb(236,238,242)', borderRadius: '18px',
        overflow: 'hidden', boxShadow: '0 10px 26px -22px rgba(0,0,0,0.3)',
      }}
    >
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
      </div>
      <div style={{ padding: '14px 16px' }}>
        <div style={{ fontWeight: 600, fontSize: '16px', letterSpacing: '-0.01em' }}>{exp.name}</div>
        <div style={{ color: 'rgb(107,114,128)', fontSize: '13px', marginTop: '4px' }}>
          {album ? (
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
  )
}

export default function AdminExperiencesList() {
  const { content, loading, error, notice } = useContent()

  return (
    <>
      <AdminHeader />
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 24px 90px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>Expériences</h1>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
            {notice && <span style={{ color: 'rgb(180,120,20)', fontSize: '14px' }}>{notice}</span>}
            {error && <span style={{ color: 'rgb(220,38,38)', fontSize: '14px' }}>{error}</span>}
          </div>
        </div>
        <p style={{ color: 'rgb(107,114,128)', margin: '0 0 26px' }}>
          Clique une expérience pour gérer son image et ses photos. Les textes de ces pages restent fixes, tu changes seulement les visuels.
        </p>

        {loading ? (
          <p style={{ color: 'rgb(107,114,128)' }}>Chargement…</p>
        ) : !content ? (
          <p style={{ color: 'rgb(190,40,40)' }}>Contenu indisponible. Recharge la page.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
            {EXPERIENCES.map((exp) => (
              <ExperienceCard key={exp.slug} exp={exp} content={content} />
            ))}
          </div>
        )}
      </main>
    </>
  )
}
