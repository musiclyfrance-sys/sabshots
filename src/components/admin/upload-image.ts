'use client'

// All image processing happens in the admin's browser (Cloudflare Workers cannot
// run native image libraries): resize to ~1600px on the long side, apply the EXIF
// orientation, encode as high-quality JPEG, then the Worker stores the file in R2.
import { adminFetch } from '@/components/admin/admin-fetch'

const MAX_SIDE = 1600
const JPEG_QUALITY = 0.88

function encodeJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Compression impossible'))),
      'image/jpeg',
      JPEG_QUALITY
    )
  })
}

function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  return { canvas, ctx }
}

// A file the browser cannot open, such as an iPhone HEIC photo in Chrome.
export class UnreadableImageError extends Error {
  constructor() {
    super('Cette photo est illisible. Exporte-la en JPEG, puis réessaie.')
  }
}

export async function resizeImage(file: File, maxSide = MAX_SIDE): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  } as ImageBitmapOptions).catch(() => { throw new UnreadableImageError() })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const { canvas, ctx } = makeCanvas(width, height)
  ctx.drawImage(bitmap, 0, 0, width, height)
  if (typeof bitmap.close === 'function') bitmap.close()
  return encodeJpeg(canvas)
}

export interface UploadResult {
  url: string
  path: string
  width: number
  height: number
  wide: boolean
}

export interface CropPixels {
  x: number
  y: number
  width: number
  height: number
}

// Loads a photo so it can be drawn on a canvas. Remote photos (media.sabshots.com)
// are requested in CORS mode with a distinct URL, so a copy cached earlier by a
// plain <img> tag cannot taint the canvas.
function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    let src = source
    if (/^https?:\/\//.test(source) && !source.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous'
      src = source + (source.includes('?') ? '&' : '?') + 'cors=1'
    }
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Image source illisible'))
    img.src = src
  })
}

async function postImage(endpoint: string, blob: Blob, folder?: string): Promise<UploadResult> {
  const fd = new FormData()
  fd.append('file', blob, 'photo.jpg')
  if (folder) fd.append('folder', folder)
  const r = await adminFetch(endpoint, { method: 'POST', body: fd })
  if (!r.ok) {
    const d = await r.json().catch(() => ({}))
    throw new Error(d.error || 'Upload impossible')
  }
  return (await r.json()) as UploadResult
}

// Bakes a manual crop (drag + zoom from react-easy-crop) into a new optimized
// image. The original is never altered, so it stays re-croppable.
export async function bakeCrop(
  source: string,
  pixels: CropPixels
): Promise<{ url: string; path: string }> {
  const img = await loadImage(source)
  const W = img.naturalWidth
  const H = img.naturalHeight
  const left = Math.min(Math.max(0, Math.round(pixels.x)), Math.max(0, W - 1))
  const top = Math.min(Math.max(0, Math.round(pixels.y)), Math.max(0, H - 1))
  const width = Math.max(1, Math.min(Math.round(pixels.width), W - left))
  const height = Math.max(1, Math.min(Math.round(pixels.height), H - top))
  if (width < 8 || height < 8) throw new Error('Zone trop petite')

  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  const outW = Math.round(width * scale)
  const outH = Math.round(height * scale)
  const { canvas, ctx } = makeCanvas(outW, outH)
  ctx.drawImage(img, left, top, width, height, 0, 0, outW, outH)

  let blob: Blob
  try {
    blob = await encodeJpeg(canvas)
  } catch {
    throw new Error('Recadrage impossible')
  }
  const res = await postImage('/api/admin/crop', blob)
  return { url: res.url, path: res.path }
}

export async function uploadImage(file: File, folder: string): Promise<UploadResult> {
  const blob = await resizeImage(file)
  return postImage('/api/admin/upload', blob, folder)
}
