// Automatic compression of a delivery photo, in the spirit of JPEGmini: each
// photo gets the lowest MozJPEG quality whose SSIMULACRA 2 score stays at the
// target, so a face seen at 100 % keeps the same detail. Validated on 16/12/2026
// against JPEGmini on three 40 Mpx Fujifilm files: same total size, better
// score on each photo (SSIMULACRA 2 and Butteraugli).
//
// Scoring the full 40 Mpx picture at every try would take too long and too
// much memory in a browser, so the search runs on a mosaic of 48 tiles of
// 256 px spread over the whole frame (aligned on the 16 px JPEG blocks). A
// mosaic score of 86.25 matches a full-picture score of 85 (calibrated with the
// official ssimulacra2 program). Small pictures are scored whole, target 85.
//
// The camera metadata (EXIF with orientation, XMP, ICC profile, maker notes)
// is copied unchanged; the pixels are never rotated.
//
// A file that was already compressed (JPEGmini, an export at 80 %) is sent as
// is: compressing it again would add a second loss on top of the first. Camera
// originals measure about 98 on the libjpeg quality scale, JPEGmini files 85 to
// 94, so only files at 95 or more are compressed.

import { Ssimulacra2Reference } from './ssimulacra2'

export interface Pixels {
  data: Uint8ClampedArray
  width: number
  height: number
}

export interface JpegCodec {
  decode(jpeg: ArrayBuffer): Promise<Pixels>
  encode(pixels: Pixels, quality: number, subsample: 1 | 2): Promise<ArrayBuffer>
}

export type CompressResult =
  | { kind: 'compressed'; bytes: Uint8Array; quality: number; subsample: 1 | 2; score: number; tries: number }
  | { kind: 'original'; reason: 'not-jpeg' | 'already' | 'decode' | 'quality' | 'gain' }

const TILE = 256
const COLS = 8
const ROWS = 6
const MOSAIC_TARGET = 86.25
const FULL_TARGET = 85
const Q_START = 92
const Q_MIN = 80
const Q_MAX = 96
const MAX_RATIO = 0.9 // keep the original when the gain is under 10 %
const MIN_SOURCE_QUALITY = 95

// Luminance table of the JPEG standard (natural order) and the zigzag order in
// which DQT segments store their 64 values.
const STD_LUMA = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
]
const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
]

// Marker segments before the image data: [marker, start, end) of each.
function segments(bytes: Uint8Array): { marker: number; start: number; end: number }[] | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  const out: { marker: number; start: number; end: number }[] = []
  let i = 2
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return null
    const marker = bytes[i + 1]
    if (marker === 0xff) {
      i += 1 // fill byte
      continue
    }
    if (marker === 0xda || marker === 0xd9) break // start of scan, end of image
    const len = (bytes[i + 2] << 8) | bytes[i + 3]
    if (len < 2 || i + 2 + len > bytes.length) return null
    out.push({ marker, start: i, end: i + 2 + len })
    i += 2 + len
  }
  return out
}

// The new JPEG with the original APP0 to APP15 segments in place of the
// encoder's JFIF header.
export function withOriginalMetadata(original: Uint8Array, encoded: Uint8Array): Uint8Array {
  const meta = (segments(original) ?? []).filter((s) => s.marker >= 0xe0 && s.marker <= 0xef)
  const encSegs = segments(encoded) ?? []
  let rest = 2
  while (encSegs.length && encSegs[0].start === rest && encSegs[0].marker >= 0xe0 && encSegs[0].marker <= 0xef) {
    rest = encSegs.shift()!.end
  }
  const metaSize = meta.reduce((s, m) => s + m.end - m.start, 0)
  const out = new Uint8Array(2 + metaSize + encoded.length - rest)
  out[0] = 0xff
  out[1] = 0xd8
  let o = 2
  for (const m of meta) {
    out.set(original.subarray(m.start, m.end), o)
    o += m.end - m.start
  }
  out.set(encoded.subarray(rest), o)
  return out
}

// Quality of the file's luminance table on the libjpeg scale (0 to 100), or
// null when the file has none.
export function estimateQuality(bytes: Uint8Array): number | null {
  for (const s of segments(bytes) ?? []) {
    if (s.marker !== 0xdb) continue
    let j = s.start + 4
    while (j < s.end) {
      const wide = bytes[j] >> 4 !== 0
      const id = bytes[j] & 15
      j += 1
      if (j + (wide ? 128 : 64) > s.end) return null
      if (id === 0) {
        let scale = 0
        for (let k = 0; k < 64; k++) {
          const v = wide ? (bytes[j + 2 * k] << 8) | bytes[j + 2 * k + 1] : bytes[j + k]
          scale += (v * 100) / STD_LUMA[ZIGZAG[k]]
        }
        scale /= 64
        return scale <= 100 ? (200 - scale) / 2 : 5000 / scale
      }
      j += wide ? 128 : 64
    }
  }
  return null
}

// Tiles spread over the frame, their corners on the 16 px block grid.
function mosaic(img: Pixels): Pixels {
  const w = TILE * COLS, h = TILE * ROWS
  const data = new Uint8ClampedArray(w * h * 4)
  for (let r = 0; r < ROWS; r++) {
    const sy = Math.min(img.height - TILE, Math.max(0, Math.round(((r + 0.5) * img.height) / ROWS / 16 - TILE / 32) * 16))
    for (let c = 0; c < COLS; c++) {
      const sx = Math.min(img.width - TILE, Math.max(0, Math.round(((c + 0.5) * img.width) / COLS / 16 - TILE / 32) * 16))
      for (let y = 0; y < TILE; y++) {
        const src = ((sy + y) * img.width + sx) * 4
        data.set(img.data.subarray(src, src + TILE * 4), ((r * TILE + y) * w + c * TILE) * 4)
      }
    }
  }
  return { data, width: w, height: h }
}

export async function compressJpeg(
  input: ArrayBuffer,
  codec: JpegCodec,
  onProgress: (fraction: number) => void = () => {}
): Promise<CompressResult> {
  const original = new Uint8Array(input)
  if (original[2] !== 0xff || !segments(original)) return { kind: 'original', reason: 'not-jpeg' }
  const sourceQuality = estimateQuality(original)
  if (sourceQuality === null || sourceQuality < MIN_SOURCE_QUALITY) return { kind: 'original', reason: 'already' }

  let img: Pixels
  try {
    img = await codec.decode(input)
  } catch {
    return { kind: 'original', reason: 'decode' }
  }
  onProgress(0.15)

  // Up to about 4.7 Mpx (retouched exports) the whole picture is scored.
  const whole = img.width * img.height <= TILE * TILE * COLS * ROWS * 1.5 || img.width < TILE || img.height < TILE
  const sample = whole ? img : mosaic(img)
  const target = whole ? FULL_TARGET : MOSAIC_TARGET
  let ref: Ssimulacra2Reference | null = new Ssimulacra2Reference(sample.data, sample.width, sample.height)
  onProgress(0.25)

  let tries = 0
  const scores = new Map<string, number>()
  const score = async (q: number, sub: 1 | 2) => {
    const key = `${sub}:${q}`
    const known = scores.get(key)
    if (known !== undefined) return known
    tries += 1
    const decoded = await codec.decode(await codec.encode(sample, q, sub))
    const s = ref!.score(decoded.data)
    scores.set(key, s)
    onProgress(Math.min(0.6, 0.25 + tries * 0.08))
    return s
  }
  // Lowest quality reaching the target, walking from 92 (where most photos land).
  const lowest = async (sub: 1 | 2): Promise<number | null> => {
    let q = Q_START
    if ((await score(q, sub)) >= target) {
      while (q > Q_MIN && (await score(q - 1, sub)) >= target) q -= 1
      return q
    }
    while (q < Q_MAX) {
      q += 1
      if ((await score(q, sub)) >= target) return q
    }
    return null
  }

  // 4:2:0 first (the browser encoder has no 4:2:2), full colour if needed.
  let subsample: 1 | 2 = 2
  let quality = await lowest(2)
  if (quality === null) {
    subsample = 1
    quality = await lowest(1)
  }
  ref = null // frees about 150 MB before the full-size encode
  if (quality === null) return { kind: 'original', reason: 'quality' }

  onProgress(0.65)
  const encoded = new Uint8Array(await codec.encode(img, quality, subsample))
  const bytes = withOriginalMetadata(original, encoded)
  onProgress(1)
  if (bytes.length > original.length * MAX_RATIO) return { kind: 'original', reason: 'gain' }
  return { kind: 'compressed', bytes, quality, subsample, score: scores.get(`${subsample}:${quality}`) ?? 0, tries }
}
