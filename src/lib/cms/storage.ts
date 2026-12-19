// Cloudflare R2 storage for the CMS. Two buckets, accessed through Worker bindings
// declared in wrangler.jsonc (never exposed to the browser):
// - MEDIA: public photos, served at https://media.sabshots.com/<key>
// - DATA: private files (content.json for the CMS, auth.json for the admin password)
import { getCloudflareContext } from '@opennextjs/cloudflare'

export const MEDIA_BASE_URL = 'https://media.sabshots.com'
export const CONTENT_KEY = 'content.json'
export const AUTH_KEY = 'auth.json'

// Minimal shape of the R2 binding methods used here (kept local so the global
// Workers types do not override the browser types used by the admin pages).
interface R2ObjectBody {
  etag: string
  json(): Promise<unknown>
  text(): Promise<string>
}
interface R2BucketLike {
  get(key: string): Promise<R2ObjectBody | null>
  // Resolves to null when the onlyIf condition is not met (nothing is written).
  put(
    key: string,
    value: ArrayBuffer | string,
    options?: {
      httpMetadata?: { contentType?: string; cacheControl?: string }
      onlyIf?: { etagMatches: string }
    }
  ): Promise<{ etag: string } | null>
}

interface StorageBindings {
  MEDIA: R2BucketLike
  DATA: R2BucketLike
}

export async function getBuckets(): Promise<StorageBindings | null> {
  try {
    const { env } = await getCloudflareContext({ async: true })
    const e = env as unknown as Partial<StorageBindings>
    if (!e.MEDIA || !e.DATA) return null
    return { MEDIA: e.MEDIA, DATA: e.DATA }
  } catch {
    return null
  }
}

export async function isStorageConfigured(): Promise<boolean> {
  return (await getBuckets()) !== null
}

export async function readDataJson<T>(key: string): Promise<T | null> {
  const b = await getBuckets()
  if (!b) return null
  const obj = await b.DATA.get(key)
  if (!obj) return null
  return (await obj.json()) as T
}

export async function writeDataJson(key: string, value: unknown): Promise<void> {
  const b = await getBuckets()
  if (!b) throw new Error('Stockage non configuré')
  await b.DATA.put(key, JSON.stringify(value), {
    httpMetadata: { contentType: 'application/json', cacheControl: 'no-store' },
  })
}

// A JSON file together with its R2 version tag (etag). The tag changes on every
// write, which lets a save detect that someone else saved in between.
export async function readDataJsonVersioned<T>(key: string): Promise<{ value: T; version: string } | null> {
  const b = await getBuckets()
  if (!b) return null
  const obj = await b.DATA.get(key)
  if (!obj) return null
  return { value: (await obj.json()) as T, version: obj.etag }
}

// Writes the file only if it is still at `expectedVersion` (null means it must not
// exist yet). Returns the new version tag, or null when the stored file has changed.
export async function writeDataJsonIfUnchanged(
  key: string,
  value: unknown,
  expectedVersion: string | null
): Promise<string | null> {
  const b = await getBuckets()
  if (!b) throw new Error('Stockage non configuré')
  const httpMetadata = { contentType: 'application/json', cacheControl: 'no-store' }
  if (expectedVersion === null) {
    if (await b.DATA.get(key)) return null
    const created = await b.DATA.put(key, JSON.stringify(value), { httpMetadata })
    return created ? created.etag : null
  }
  const written = await b.DATA.put(key, JSON.stringify(value), {
    httpMetadata,
    onlyIf: { etagMatches: expectedVersion },
  })
  return written ? written.etag : null
}

// Stores an image in the public MEDIA bucket and returns its public URL.
export async function putMedia(key: string, body: ArrayBuffer, contentType: string): Promise<string> {
  const b = await getBuckets()
  if (!b) throw new Error('Stockage non configuré')
  await b.MEDIA.put(key, body, {
    httpMetadata: { contentType, cacheControl: 'public, max-age=31536000, immutable' },
  })
  return `${MEDIA_BASE_URL}/${key}`
}
