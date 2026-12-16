// Web Worker of the admin upload: compresses one JPEG at a time with MozJPEG
// (WebAssembly build of @jsquash/jpeg 1.6.0, served from public/codec) and the
// SSIMULACRA 2 search of src/lib/transfer/compress/search.ts.

import encode, { init as initEncode } from '@jsquash/jpeg/encode'
import decode, { init as initDecode } from '@jsquash/jpeg/decode'
import { compressJpeg, type CompressResult, type JpegCodec } from '@/lib/transfer/compress/search'

export interface CompressJob {
  id: number
  buffer: ArrayBuffer
}

export type CompressMessage =
  | { id: number; progress: number }
  | { id: number; result: CompressResult }
  | { id: number; error: string }

const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<CompressJob>) => void) | null
  postMessage(message: CompressMessage, transfer?: Transferable[]): void
}

async function loadModule(name: string): Promise<WebAssembly.Module> {
  const res = await fetch(`/codec/${name}`)
  if (!res.ok) throw new Error(`codec ${res.status}`)
  return WebAssembly.compile(await res.arrayBuffer())
}

let ready: Promise<void> | null = null
const setup = () =>
  (ready ??= Promise.all([loadModule('mozjpeg_enc.wasm'), loadModule('mozjpeg_dec.wasm')]).then(async ([enc, dec]) => {
    // The typings only list the options argument; the code also takes a compiled module.
    await initEncode(enc as never)
    await initDecode(dec as never)
  }))

const codec: JpegCodec = {
  async decode(jpeg) {
    const img = await decode(jpeg, { preserveOrientation: false }) // raw pixels, EXIF orientation kept as is
    return { data: img.data, width: img.width, height: img.height }
  },
  encode(px, quality, subsample) {
    const data = { data: px.data, width: px.width, height: px.height, colorSpace: 'srgb' } as ImageData
    return encode(data, { quality, auto_subsample: false, chroma_subsample: subsample })
  },
}

ctx.onmessage = async (e) => {
  const { id, buffer } = e.data
  try {
    await setup()
    const result = await compressJpeg(buffer, codec, (progress) => ctx.postMessage({ id, progress }))
    ctx.postMessage({ id, result }, result.kind === 'compressed' ? [result.bytes.buffer as ArrayBuffer] : [])
  } catch (err) {
    ready = null // a failed codec load is retried with the next photo
    ctx.postMessage({ id, error: err instanceof Error ? err.message : 'compression' })
  }
}
