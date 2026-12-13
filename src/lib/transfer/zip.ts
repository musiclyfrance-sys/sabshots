// Streaming ZIP ("stored", no compression: JPEGs do not compress) built on the
// fly from R2 objects. The CRC-32 of each photo is computed in the admin
// browser at upload time, so the Worker only copies bytes and stays cheap.
import { safeFileName, ZIP_PART_SIZE, type TransferPhoto } from './config'

// Keeps every ZIP under 4 GB, the limit of the classic ZIP format.
export const MAX_PART_BYTES = 3_500_000_000

// Splits the photos in ZIP files. Shared by the page (to list the files) and the
// Worker (to build file n), so both always agree.
export function zipParts(photos: TransferPhoto[]): TransferPhoto[][] {
  const parts: TransferPhoto[][] = []
  let current: TransferPhoto[] = []
  let bytes = 0
  for (const p of photos) {
    if (current.length > 0 && (current.length >= ZIP_PART_SIZE || bytes + p.size > MAX_PART_BYTES)) {
      parts.push(current)
      current = []
      bytes = 0
    }
    current.push(p)
    bytes += p.size
  }
  if (current.length > 0) parts.push(current)
  return parts
}

// Original file names, made safe and unique inside one ZIP ("IMG_1.JPG" twice
// becomes "IMG_1.JPG" and "IMG_1 (2).JPG").
export function uniqueNames(photos: { idx: number; name: string }[]): string[] {
  const used = new Set<string>()
  return photos.map((p) => {
    const name = safeFileName(p.name, p.idx)
    const dot = name.lastIndexOf('.')
    const stem = dot > 0 ? name.slice(0, dot) : name
    const ext = dot > 0 ? name.slice(dot) : ''
    let candidate = name
    for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${stem} (${n})${ext}`
    used.add(candidate.toLowerCase())
    return candidate
  })
}

// Header value that keeps accents and spaces in the downloaded file name.
export function contentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`
}

export interface ZipEntry {
  name: string
  size: number
  crc32: number
  open: () => Promise<ReadableStream<Uint8Array> | null>
}

const LOCAL_HEADER = 30
const CENTRAL_HEADER = 46
const END_RECORD = 22
const encoder = new TextEncoder()

export function zipLength(entries: ZipEntry[]): number {
  let total = END_RECORD
  for (const e of entries) {
    const n = encoder.encode(e.name).length
    total += LOCAL_HEADER + n + e.size + CENTRAL_HEADER + n
  }
  return total
}

function dosDateTime(d: Date): { time: number; date: number } {
  return {
    time: (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | Math.floor(d.getUTCSeconds() / 2),
    date: ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate(),
  }
}

function header(size: number, write: (view: DataView) => void): Uint8Array {
  const buf = new Uint8Array(size)
  write(new DataView(buf.buffer))
  return buf
}

interface StreamPair {
  readable: ReadableStream<Uint8Array>
  writable: WritableStream<Uint8Array>
}

// Builds the ZIP as a stream. In the Worker, a FixedLengthStream announces the
// exact size, so browsers show a real progress bar.
export function zipStream(entries: ZipEntry[], when: Date): ReadableStream<Uint8Array> {
  const total = zipLength(entries)
  const Fixed = (globalThis as unknown as { FixedLengthStream?: new (n: number) => StreamPair }).FixedLengthStream
  const { readable, writable }: StreamPair = Fixed ? new Fixed(total) : new TransformStream<Uint8Array, Uint8Array>()
  const { time, date } = dosDateTime(when)
  let writer: WritableStreamDefaultWriter<Uint8Array> | null = writable.getWriter()

  const run = async () => {
    const central: Uint8Array[] = []
    let offset = 0
    for (const e of entries) {
      const name = encoder.encode(e.name)
      const local = header(LOCAL_HEADER + name.length, (v) => {
        v.setUint32(0, 0x04034b50, true)
        v.setUint16(4, 10, true) // version needed
        v.setUint16(6, 0x0800, true) // UTF-8 names
        v.setUint16(8, 0, true) // stored
        v.setUint16(10, time, true)
        v.setUint16(12, date, true)
        v.setUint32(14, e.crc32 >>> 0, true)
        v.setUint32(18, e.size, true)
        v.setUint32(22, e.size, true)
        v.setUint16(26, name.length, true)
        v.setUint16(28, 0, true)
      })
      local.set(name, LOCAL_HEADER)
      await writer!.write(local)
      const body = await e.open()
      if (!body) throw new Error(`missing ${e.name}`)
      writer!.releaseLock()
      writer = null
      await body.pipeTo(writable, { preventClose: true })
      writer = writable.getWriter()

      const entry = header(CENTRAL_HEADER + name.length, (v) => {
        v.setUint32(0, 0x02014b50, true)
        v.setUint16(4, 20, true) // made by
        v.setUint16(6, 10, true) // needed
        v.setUint16(8, 0x0800, true)
        v.setUint16(10, 0, true)
        v.setUint16(12, time, true)
        v.setUint16(14, date, true)
        v.setUint32(16, e.crc32 >>> 0, true)
        v.setUint32(20, e.size, true)
        v.setUint32(24, e.size, true)
        v.setUint16(28, name.length, true)
        v.setUint32(42, offset, true)
      })
      entry.set(name, CENTRAL_HEADER)
      central.push(entry)
      offset += local.length + e.size
    }
    let centralSize = 0
    for (const c of central) {
      await writer!.write(c)
      centralSize += c.length
    }
    await writer!.write(
      header(END_RECORD, (v) => {
        v.setUint32(0, 0x06054b50, true)
        v.setUint16(8, entries.length, true)
        v.setUint16(10, entries.length, true)
        v.setUint32(12, centralSize, true)
        v.setUint32(16, offset, true)
      })
    )
    await writer!.close()
  }

  run().catch(async (err) => {
    // Ends the download with an error instead of leaving it hanging.
    try {
      if (writer) await writer.abort(err)
      else await writable.abort(err)
    } catch {
      // The stream is already closed or errored.
    }
  })
  return readable
}
