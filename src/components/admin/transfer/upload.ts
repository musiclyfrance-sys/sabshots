// Browser side of the photo upload (admin). For each JPEG:
// 1. automatic compression (compress.ts): the lowest quality that keeps the
//    detail, camera metadata kept; the original is sent when it fails or gains
//    less than 10 %,
// 2. CRC-32 of the file sent (needed by the Worker to build ZIP files cheaply),
// 3. a 2048 px "view" version and a 720 px thumbnail made with a canvas,
// 4. the three files sent straight to R2 through the Worker, then recorded.

import { compressPhoto } from './compress'

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

export async function crc32OfFile(file: Blob): Promise<number> {
  let crc = 0xffffffff
  const reader = file.stream().getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    for (let i = 0; i < value.length; i++) crc = CRC_TABLE[(crc ^ value[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

type Drawable = ImageBitmap | HTMLImageElement | HTMLCanvasElement

async function decode(file: File): Promise<{ source: Drawable; width: number; height: number; release: () => void }> {
  try {
    // Applies the EXIF orientation, like the Photos app does.
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() }
  } catch {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.src = url
    await img.decode()
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) }
  }
}

function drawScaled(source: Drawable, width: number, height: number, maxSide: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Conversion JPEG impossible'))), 'image/jpeg', quality)
  )
}

export interface Prepared {
  width: number
  height: number
  view: Blob
  thumb: Blob
}

export async function preparePhoto(file: File): Promise<Prepared> {
  const image = await decode(file)
  try {
    const viewCanvas = drawScaled(image.source, image.width, image.height, 2048)
    const view = await toJpeg(viewCanvas, 0.86)
    const thumb = await toJpeg(drawScaled(viewCanvas, viewCanvas.width, viewCanvas.height, 720), 0.8)
    return { width: image.width, height: image.height, view, thumb }
  } finally {
    image.release()
  }
}

export class AuthError extends Error {}
// A failure that may pass on a new try: network down, timeout, server busy.
export class NetworkError extends Error {}
// The upload was abandoned because its delivery was forgotten (deleted, erased, logout).
export class Cancelled extends Error {}

const transient = (status: number) => status >= 500 || status === 429

const STALL_MS = 90_000 // a send that stops moving this long is tried again

// PUT with upload progress (fetch cannot report it).
function xhrPut(url: string, body: Blob, onProgress: (loaded: number) => void): Promise<number> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    let stall: ReturnType<typeof setTimeout> | undefined
    const watch = () => {
      clearTimeout(stall)
      stall = setTimeout(() => {
        xhr.abort()
        reject(new NetworkError('Délai dépassé'))
      }, STALL_MS)
    }
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', 'image/jpeg')
    xhr.upload.onprogress = (e) => {
      watch()
      onProgress(e.loaded)
    }
    xhr.onload = () => {
      clearTimeout(stall)
      resolve(xhr.status)
    }
    xhr.onerror = () => {
      clearTimeout(stall)
      reject(new NetworkError('Réseau indisponible'))
    }
    watch()
    xhr.send(body)
  })
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function putWithRetry(url: string, body: Blob, onProgress: (loaded: number) => void): Promise<void> {
  let lastError: unknown = null
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const status = await xhrPut(url, body, onProgress)
      if (status >= 200 && status < 300) return
      if (status === 401) throw new AuthError('Session expirée')
      lastError = transient(status) ? new NetworkError(`Erreur ${status}`) : new Error(`Erreur ${status}`)
      if (!transient(status)) break
    } catch (err) {
      if (err instanceof AuthError) throw err
      lastError = err
    }
    onProgress(0)
    if (attempt < 3) await sleep(1500 * 2 ** attempt) // no wait after the last try
  }
  throw lastError instanceof Error ? lastError : new Error('Envoi impossible')
}

export interface UploadResult {
  size: number // bytes stored (compressed file, or the original)
  srcSize: number // bytes of the file chosen by Yassir
  width: number
  height: number
}

export async function uploadPhoto(
  code: string,
  idx: number,
  file: File,
  onProgress: (fraction: number) => void,
  order: string | null = null, // retouched photo of this paid order
  compress = true,
  alive: () => boolean = () => true // false once the delivery is forgotten: nothing more is sent
): Promise<UploadResult> {
  const check = () => {
    if (!alive()) throw new Cancelled()
  }
  // Compression first (half of the progress bar), then the three uploads.
  const share = compress ? 0.5 : 0
  check()
  const packed = compress ? await compressPhoto(file, (p) => onProgress(p * share)) : null
  check()
  const orig: Blob = packed?.kind === 'compressed' ? new Blob([packed.bytes as BlobPart], { type: 'image/jpeg' }) : file
  const [prepared, crc32] = await Promise.all([preparePhoto(file), crc32OfFile(orig)])
  const base = `/api/admin/transfer/${code}/photo/${idx}`
  const total = orig.size + prepared.view.size + prepared.thumb.size
  let doneBefore = 0
  const step = async (variant: 'thumb' | 'view' | 'orig', blob: Blob) => {
    check()
    await putWithRetry(`${base}/${variant}`, blob, (loaded) => onProgress(share + ((1 - share) * (doneBefore + loaded)) / total))
    doneBefore += blob.size
  }
  await step('thumb', prepared.thumb)
  await step('view', prepared.view)
  await step('orig', orig)
  check()
  let res: Response
  try {
    res = await fetch(base, {
      method: 'POST',
      signal: AbortSignal.timeout(STALL_MS),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: file.name,
        crc32,
        width: prepared.width,
        height: prepared.height,
        srcSize: file.size,
        ...(order ? { order } : {}),
      }),
    })
  } catch {
    throw new NetworkError('Réseau indisponible')
  }
  if (res.status === 401) throw new AuthError('Session expirée')
  if (!res.ok) {
    const message = `Enregistrement impossible (${res.status})`
    throw transient(res.status) ? new NetworkError(message) : new Error(message)
  }
  onProgress(1)
  return { size: orig.size, srcSize: file.size, width: prepared.width, height: prepared.height }
}

export function isJpeg(file: File): boolean {
  return file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)
}
