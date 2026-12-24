'use client'

// Photo grid of an experience page: upload, drag to reorder, alt text, landscape or
// portrait, crop, use as cover and delete, adapted from the portfolio album editor.
// Each tile has the shape the photo takes in the public gallery. The caller owns
// the list (every mutation goes up through onChange), and deleting a photo only
// removes it from the list: the R2 object is never deleted.
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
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
import type { Area } from 'react-easy-crop'
import CropModal from '@/components/admin/CropModal'
import { uploadImage, bakeCrop, UnreadableImageError } from '@/components/admin/upload-image'
import type { CmsPhoto } from '@/lib/cms/types'

function uid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'p-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}

const altFieldStyle: React.CSSProperties = {
  width: '100%', padding: '7px 9px', borderRadius: '11px',
  border: '1px solid rgb(224,226,232)', fontSize: '12px', fontFamily: 'inherit', background: 'white',
}
const miniBtn: React.CSSProperties = { padding: '5px 9px', borderRadius: '8px', border: '1px solid rgb(228,230,236)', background: 'white', fontSize: '11px', fontWeight: 600, cursor: 'pointer', color: 'rgb(60,64,72)' }

function PhotoTile({
  photo, isCover, onAlt, onFormat, onCrop, onSetCover, onDelete,
}: {
  photo: CmsPhoto
  isCover: boolean
  onAlt: (alt: string) => void
  onFormat: () => void
  onCrop: () => void
  onSetCover: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: photo.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.55 : 1, zIndex: isDragging ? 20 : 1, position: 'relative', background: 'white', border: isCover ? '2px solid rgb(37,211,102)' : '1px solid rgb(236,238,242)', borderRadius: '14px', overflow: 'hidden' }}>
      <div style={{ position: 'relative', aspectRatio: photo.wide ? '3 / 2' : '2 / 3', background: 'rgb(232,234,239)' }}>
        <Image src={photo.src} alt={photo.alt} fill style={{ objectFit: 'cover' }} sizes="280px" />
        <button {...attributes} {...listeners} aria-label="Déplacer" style={{ position: 'absolute', top: '6px', left: '6px', width: '30px', height: '30px', borderRadius: '8px', border: 'none', background: 'rgba(255,255,255,0.9)', cursor: 'grab', touchAction: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="rgb(90,94,102)" aria-hidden="true"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>
        </button>
        {isCover && <span style={{ position: 'absolute', bottom: '6px', left: '6px', background: 'rgb(37,211,102)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '3px 7px', borderRadius: '7px' }}>COVER</span>}
      </div>
      <div style={{ padding: '8px' }}>
        <input value={photo.alt} onChange={(e) => onAlt(e.target.value)} aria-label="Texte alt de la photo" placeholder="Texte alt (SEO)" style={altFieldStyle} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '7px' }}>
          <button type="button" onClick={onFormat} style={miniBtn}>{photo.wide ? 'Paysage' : 'Portrait'}</button>
          <button type="button" onClick={onCrop} style={miniBtn}>Cadrer</button>
          <button type="button" onClick={onSetCover} style={miniBtn}>Cover</button>
          <button type="button" onClick={onDelete} className="max-md:ml-auto" style={{ ...miniBtn, color: 'rgb(190,40,40)' }}>Suppr.</button>
        </div>
      </div>
    </div>
  )
}

export function ExperiencePhotosGrid({
  photos, onChange, folder, defaultAlt, coverSrc, onSetCover, onBusyChange,
}: {
  photos: CmsPhoto[]
  onChange: (photos: CmsPhoto[]) => void
  folder: string
  defaultAlt: string
  coverSrc?: string // image currently used as cover, marked in the grid
  onSetCover: (photo: CmsPhoto) => void
  // Reports the upload loop to the parent, which locks saving while photos are
  // still arriving.
  onBusyChange?: (busy: boolean) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState('')
  const [cropId, setCropId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const msgTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Latest list and alt text, so sequential uploads (and a reorder or a new page name
  // landing mid-upload) build on the freshest state even though the component is controlled.
  const photosRef = useRef(photos)
  const altRef = useRef(defaultAlt)
  // Framing each photo had in the format it left, to find it back when the format
  // is switched to and fro.
  const framings = useRef(new Map<string, Pick<CmsPhoto, 'src' | 'crop'>>())
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  useEffect(() => { photosRef.current = photos }, [photos])
  useEffect(() => { altRef.current = defaultAlt }, [defaultAlt])

  function apply(next: CmsPhoto[]) {
    photosRef.current = next
    onChange(next)
  }

  function patch(id: string, change: Partial<CmsPhoto>) {
    apply(photosRef.current.map((p) => (p.id === id ? { ...p, ...change } : p)))
  }

  // A photo cropped for the format it leaves starts again from the full picture, so
  // the new frame never cuts into an earlier crop.
  function switchFormat(photo: CmsPhoto) {
    const wide = !photo.wide
    framings.current.set(`${photo.id} ${photo.wide}`, { src: photo.src, crop: photo.crop })
    const known = framings.current.get(`${photo.id} ${wide}`)
    patch(photo.id, { wide, ...(known ?? { src: (photo.crop && photo.original) || photo.src, crop: undefined }) })
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const list = photosRef.current
    const from = list.findIndex((p) => p.id === active.id)
    const to = list.findIndex((p) => p.id === over.id)
    if (from < 0 || to < 0) return
    apply(arrayMove(list, from, to))
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    onBusyChange?.(true)
    clearTimeout(msgTimer.current)
    setMsg('')
    const unreadable: string[] = []
    try {
      for (const file of Array.from(files)) {
        // An unreadable photo is named at the end and does not stop the next ones.
        const res = await uploadImage(file, folder).catch((e) => {
          if (e instanceof UnreadableImageError) return null
          throw e
        })
        if (!res) { unreadable.push(file.name); continue }
        const photo: CmsPhoto = {
          id: uid(), src: res.url, original: res.url, path: res.path,
          alt: altRef.current,
          wide: res.wide, width: res.width, height: res.height,
        }
        apply([...photosRef.current, photo])
      }
      if (unreadable.length > 0) {
        setMsg(`Le navigateur ne peut pas lire ${unreadable.join(', ')}. Exporte en JPEG, puis réessaie.`)
        return
      }
      setMsg('Photos ajoutées ✓')
      msgTimer.current = setTimeout(() => setMsg(''), 2500)
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setUploading(false)
      onBusyChange?.(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function onCropSave(percent: Area, pixels: Area) {
    const photo = cropId ? photosRef.current.find((p) => p.id === cropId) : undefined
    const source = photo?.original || photo?.src || ''
    if (!photo || !source) return
    const { url } = await bakeCrop(source, pixels)
    patch(photo.id, { src: url, crop: percent, original: source })
    setCropId(null)
  }

  const cropPhoto = cropId ? photos.find((p) => p.id === cropId) : undefined

  return (
    <>
      {/* Upload */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={(e) => onFiles(e.target.files)} style={{ display: 'none' }} />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} style={{ padding: '12px 20px', borderRadius: '12px', border: 'none', background: 'rgb(17,17,19)', color: 'white', fontSize: '14px', fontWeight: 600, cursor: uploading ? 'default' : 'pointer' }}>
          {uploading ? 'Compression + upload…' : '+ Ajouter des photos'}
        </button>
        <span style={{ color: 'rgb(107,114,128)', fontSize: '13px' }}>Compression et SEO automatiques. Glisse les photos pour les réordonner.</span>
        {msg && <span role="status" style={{ color: msg.includes('✓') ? 'rgb(22,163,74)' : 'rgb(220,38,38)', fontSize: '13px', fontWeight: 600 }}>{msg}</span>}
      </div>

      {/* Photos grid */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={photos.map((p) => p.id)} strategy={rectSortingStrategy}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: '14px', alignItems: 'start' }}>
            {photos.map((photo) => (
              <PhotoTile
                key={photo.id}
                photo={photo}
                isCover={!!coverSrc && photo.src === coverSrc}
                onAlt={(alt) => patch(photo.id, { alt })}
                onFormat={() => switchFormat(photo)}
                onCrop={() => setCropId(photo.id)}
                onSetCover={() => onSetCover(photo)}
                onDelete={() => apply(photosRef.current.filter((p) => p.id !== photo.id))}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {photos.length === 0 && (
        <p style={{ color: 'rgb(107,114,128)', fontSize: '14px', margin: '8px 0 0' }}>Aucune photo. Ajoute tes premières photos ci-dessus.</p>
      )}

      {cropPhoto && (
        <CropModal
          src={cropPhoto.original || cropPhoto.src}
          aspect={cropPhoto.wide ? 3 / 2 : 2 / 3}
          initial={cropPhoto.crop}
          onCancel={() => setCropId(null)}
          onSave={onCropSave}
        />
      )}
    </>
  )
}
