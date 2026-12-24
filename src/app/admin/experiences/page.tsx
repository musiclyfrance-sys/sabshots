'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, rectSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import AdminHeader from '@/components/admin/AdminHeader'
import { heldChanges } from '@/components/admin/held-changes'
import { useContent, slugify } from '@/components/admin/useContent'
import { useLeaveGuard } from '@/components/admin/useLeaveGuard'
import { fallbackCover, listExperiences, type ExperienceEntry } from '@/lib/experience-merge'
import { EXPERIENCES } from '@/lib/experiences'
import type { CmsAlbum, CmsContent, CmsExperienceOverride } from '@/lib/cms/types'

// The part of the content this page edits: the created pages and the card order.
type ExperienceSettings = Pick<CmsContent, 'experiences' | 'experienceOrder'>

// Drops the empty record and an order identical to the default one, so
// content.json only stores what was really changed.
function cleanSettings({ experiences, experienceOrder }: ExperienceSettings): ExperienceSettings {
  const kept = experiences && Object.keys(experiences).length > 0 ? experiences : undefined
  const byDefault = listExperiences({ experiences: kept }).map((e) => e.slug)
  const chosen = listExperiences({ experiences: kept, experienceOrder }).map((e) => e.slug)
  return { experiences: kept, experienceOrder: chosen.join() === byDefault.join() ? undefined : chosen }
}

function photoSummary({ exp, override }: ExperienceEntry, album: CmsAlbum | undefined): string {
  const plural = (n: number) => (n > 1 ? 's' : '')
  const own = override?.galleryPhotos?.length ?? 0
  if (own) return `${own} photo${plural(own)} propre${plural(own)} à la page`
  const linked = Math.min(6, album?.photos.length ?? 0)
  if (album && linked) return `${linked} photo${plural(linked)} de l’album ${album.title}`
  const original = exp.galleryPhotos?.length ?? 0
  return original ? `${original} photo${plural(original)} d’origine` : 'Aucune photo'
}

function ExperienceCard({ entry, albums, onDelete }: {
  entry: ExperienceEntry
  albums: CmsAlbum[]
  onDelete: (slug: string, name: string) => void
}) {
  const { slug, exp, override, isCustom, isDraft } = entry
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: slug })
  const album = albums.find((a) => a.slug === exp.coverAlbumSlug)
  const cover = override?.cardImage
    ? { src: override.cardImage, alt: override.cardImageAlt || exp.h1 }
    : fallbackCover(exp, override, album)

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.55 : 1,
        zIndex: isDragging ? 20 : 1,
        position: 'relative',
        background: 'white',
        border: '1px solid rgb(236,238,242)',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: isDragging ? '0 20px 40px -16px rgba(0,0,0,0.3)' : '0 10px 26px -22px rgba(0,0,0,0.3)',
      }}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label="Déplacer l’expérience"
        style={{
          position: 'absolute', top: '10px', left: '10px', zIndex: 5,
          width: '34px', height: '34px', borderRadius: '10px', border: 'none',
          background: 'rgba(255,255,255,0.9)', color: 'rgb(80,84,92)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'grab', touchAction: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
          <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
          <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
        </svg>
      </button>

      <Link href={`/admin/experiences/${slug}`} style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
        <div style={{ position: 'relative', aspectRatio: '3 / 2', background: 'rgb(232,234,239)' }}>
          {cover ? (
            <Image src={cover.src} alt={cover.alt} fill style={{ objectFit: 'cover' }} sizes="360px" />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'rgb(150,154,162)', fontSize: '13px' }}>
              Pas encore de cover
            </div>
          )}
          {isDraft && (
            <span style={{ position: 'absolute', bottom: '10px', left: '10px', background: 'rgb(251,191,36)', color: 'rgb(92,55,3)', fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '7px' }}>
              BROUILLON
            </span>
          )}
        </div>
        <div style={{ padding: '14px 16px' }}>
          <div style={{ fontWeight: 600, fontSize: '16px', letterSpacing: '-0.01em' }}>{exp.name}</div>
          <div style={{ color: 'rgb(107,114,128)', fontSize: '13px', marginTop: '2px' }}>{photoSummary(entry, album)}</div>
        </div>
      </Link>

      {isCustom && (
        <button
          onClick={() => onDelete(slug, exp.name)}
          style={{
            position: 'absolute', top: '10px', right: '10px', zIndex: 5,
            padding: '6px 10px', borderRadius: '9px', border: 'none',
            background: 'rgba(255,255,255,0.92)', color: 'rgb(190,40,40)',
            fontSize: '12px', fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
          }}
        >
          Supprimer
        </button>
      )}
    </div>
  )
}

export default function AdminExperiencesList() {
  const router = useRouter()
  const { content, loading, saving, error, notice, save } = useContent()
  const [settings, setSettings] = useState<ExperienceSettings>({})
  const [dirty, setDirty] = useState(false)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [msg, setMsg] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  useLeaveGuard(dirty)

  // Editable copy of the loaded settings, resynchronized during render when the
  // document changes (initial load, then after each save).
  const [synced, setSynced] = useState<CmsContent | null>(null)
  if (content && synced !== content) {
    setSynced(content)
    setSettings({ experiences: content.experiences, experienceOrder: content.experienceOrder })
  }

  const entries = listExperiences(settings)

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (saving || !over || active.id === over.id) return
    const slugs = entries.map((entry) => entry.slug)
    const from = slugs.indexOf(String(active.id))
    const to = slugs.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    setSettings({ ...settings, experienceOrder: arrayMove(slugs, from, to) })
    setDirty(true)
  }

  function deleteExperience(slug: string, name: string) {
    if (saving || !confirm(`Supprimer « ${name} » ? Sa page disparaîtra du site à l’enregistrement.`)) return
    const experiences = { ...(settings.experiences ?? {}) }
    delete experiences[slug]
    setSettings({ ...settings, experiences })
    setDirty(true)
  }

  async function persist(next: ExperienceSettings): Promise<boolean> {
    if (!content) return false
    const ok = await save({ ...content, ...cleanSettings(next) })
    if (ok) {
      setDirty(false)
      setMsg('Enregistré ✓')
      setTimeout(() => setMsg(''), 2500)
    }
    return ok
  }

  // A new experience starts as a draft: nothing is public until it is published
  // from its own page.
  async function createExperience() {
    const name = newName.trim()
    if (!name || saving) return
    const taken = new Set([...EXPERIENCES.map((e) => e.slug), ...Object.keys(settings.experiences ?? {})])
    const base = slugify(/photo/i.test(name) ? name : `${name} photoshoot`)
    let slug = base
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
    const created: CmsExperienceOverride = { custom: true, draft: true, name }
    const ok = await persist({ ...settings, experiences: { ...(settings.experiences ?? {}), [slug]: created } })
    if (!ok) return
    setNewName('') // a second click while the page opens must not create a twin
    heldChanges.delete(slug) // left by a deleted page of the same name
    router.push(`/admin/experiences/${slug}`)
  }

  const canSave = dirty && !saving
  const canCreate = !!newName.trim() && !saving

  return (
    <>
      {/* On a phone, every button is large enough for a finger. */}
      <style>{'@media (max-width: 767px) { main button { min-width: 44px; min-height: 44px } }'}</style>
      <AdminHeader />
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 24px 90px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>Expériences</h1>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
            {msg && <span role="status" style={{ color: 'rgb(22,163,74)', fontSize: '14px', fontWeight: 600 }}>{msg}</span>}
            {error && <span role="alert" style={{ color: 'rgb(220,38,38)', fontSize: '14px' }}>{error}</span>}
            {notice && <span style={{ color: 'rgb(180,120,20)', fontSize: '14px' }}>{notice}</span>}
            <button
              onClick={() => persist(settings)}
              disabled={!canSave}
              style={{
                padding: '10px 18px', borderRadius: '11px', border: 'none', fontSize: '14px', fontWeight: 600, flexShrink: 0,
                background: canSave ? 'rgb(37,211,102)' : 'rgb(220,222,228)',
                color: canSave ? 'white' : 'rgb(140,144,152)',
                cursor: canSave ? 'pointer' : 'default',
              }}
            >
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </div>
        <p style={{ color: 'rgb(107,114,128)', margin: '0 0 26px' }}>
          Glisse les expériences pour les réordonner. Clique sur une expérience pour modifier sa cover, ses textes et ses photos.
          Les pages d’origine ne se suppriment pas, car des articles y renvoient.
        </p>

        {loading ? (
          <p style={{ color: 'rgb(107,114,128)' }}>Chargement…</p>
        ) : !content ? (
          <p style={{ color: 'rgb(190,40,40)' }}>Contenu indisponible. Recharge la page.</p>
        ) : (
          <>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={entries.map((entry) => entry.slug)} strategy={rectSortingStrategy}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
                  {entries.map((entry) => (
                    <ExperienceCard key={entry.slug} entry={entry} albums={content.albums} onDelete={deleteExperience} />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            <div style={{ marginTop: '28px' }}>
              {adding ? (
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Repeated here, because the one at the top is out of sight. */}
                  {error && <p role="alert" style={{ flexBasis: '100%', margin: 0, color: 'rgb(220,38,38)', fontSize: '14px' }}>{error}</p>}
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') createExperience() }}
                    aria-label="Nom de la nouvelle expérience"
                    placeholder="Nom, par exemple Pont Alexandre III"
                    maxLength={40}
                    style={{ padding: '11px 14px', borderRadius: '11px', border: '1px solid rgb(224,226,232)', fontSize: '15px', fontFamily: 'inherit', minWidth: '280px' }}
                  />
                  <button onClick={createExperience} disabled={!canCreate} style={{ padding: '11px 18px', borderRadius: '11px', border: 'none', background: 'rgb(17,17,19)', color: 'white', fontWeight: 600, fontSize: '14px', cursor: canCreate ? 'pointer' : 'default', opacity: canCreate ? 1 : 0.6 }}>
                    Créer et éditer
                  </button>
                  <button onClick={() => { setAdding(false); setNewName('') }} style={{ padding: '11px 14px', borderRadius: '11px', border: '1px solid rgb(224,226,232)', background: 'white', fontSize: '14px', cursor: 'pointer' }}>
                    Annuler
                  </button>
                  <span style={{ color: 'rgb(107,114,128)', fontSize: '13px' }}>Elle reste en brouillon, invisible sur le site, jusqu’à ce que tu la publies.</span>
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
