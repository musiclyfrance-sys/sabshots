// Shared handler for admin image uploads. The browser already resizes and encodes
// the photo as JPEG (see components/admin/upload-image.ts), so the Worker only
// validates it, reads its real dimensions and stores it in the public MEDIA bucket.
import { putMedia } from './storage'

const MAX_BYTES = 15 * 1024 * 1024

// Reads width/height from the JPEG SOF marker (no image library needed on Workers).
export function jpegSize(buf: Uint8Array): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null
  let i = 2
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++
      continue
    }
    const marker = buf[i + 1]
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2
      continue
    }
    const len = (buf[i + 2] << 8) | buf[i + 3]
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isSof) {
      const height = (buf[i + 5] << 8) | buf[i + 6]
      const width = (buf[i + 7] << 8) | buf[i + 8]
      return width && height ? { width, height } : null
    }
    i += 2 + len
  }
  return null
}

export async function handleImageUpload(request: Request, forcedFolder?: string): Promise<Response> {
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ error: 'Requête invalide' }, { status: 400 })
  }

  const file = form.get('file')
  if (!(file instanceof File)) return Response.json({ error: 'Aucun fichier' }, { status: 400 })
  if (file.size > MAX_BYTES) return Response.json({ error: 'Image trop lourde' }, { status: 413 })

  const folder =
    forcedFolder ?? (String(form.get('folder') || 'uploads').replace(/[^a-z0-9-_]/gi, '') || 'uploads')

  const body = await file.arrayBuffer()
  const size = jpegSize(new Uint8Array(body))
  if (!size) return Response.json({ error: 'Image illisible' }, { status: 400 })

  const rand = crypto.randomUUID().slice(0, 8)
  const path = `${folder}/${Date.now()}-${rand}.jpg`
  try {
    const url = await putMedia(path, body, 'image/jpeg')
    return Response.json({ url, path, width: size.width, height: size.height, wide: size.width >= size.height })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
}
