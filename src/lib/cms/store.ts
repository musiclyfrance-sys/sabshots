// Content store backed by Cloudflare R2 (a single content.json object in the
// private DATA bucket). Reads fall back to the seed (built from site-data.ts) only
// while nothing is stored yet (a brand-new site, or local dev without buckets).
import type { CmsContent } from './types'
import { seedContent } from './seed'
import { CONTENT_KEY, readDataJson, readDataJsonVersioned, writeDataJsonIfUnchanged } from './storage'

// A real read or parse error is NOT hidden behind the seed: pages are only
// re-rendered on a save or a deploy, so a page rendered from the seed would stay
// wrong. The failed request answers 500 and the next one simply tries again.
async function readStored(): Promise<CmsContent | null> {
  const parsed = await readDataJson<CmsContent>(CONTENT_KEY)
  if (parsed === null) return null
  if (!Array.isArray(parsed.albums) || !Array.isArray(parsed.posts)) {
    throw new Error('content.json ne correspond pas à la structure attendue')
  }
  return parsed
}

export async function getContent(): Promise<CmsContent> {
  return (await readStored()) ?? seedContent()
}

export interface VersionedContent {
  content: CmsContent
  // Version tag of content.json in R2; null while nothing is stored yet (seed content).
  version: string | null
}

// Admin read. Unlike getContent(), a storage error is not hidden behind the seed,
// so the admin can never load placeholder content and then save it over the real one.
export async function getContentWithVersion(): Promise<VersionedContent> {
  const stored = await readDataJsonVersioned<CmsContent>(CONTENT_KEY)
  if (!stored) return { content: seedContent(), version: null }
  if (!stored.value || !Array.isArray(stored.value.albums)) throw new Error('Contenu illisible')
  return { content: stored.value, version: stored.version }
}

// Saves only if content.json is still at `expectedVersion`. Returns the new version,
// or null when the file changed in the meantime (the caller reports a conflict).
export async function saveContent(content: CmsContent, expectedVersion: string | null): Promise<string | null> {
  return writeDataJsonIfUnchanged(CONTENT_KEY, content, expectedVersion)
}

export async function hasStoredContent(): Promise<boolean> {
  return (await readStored()) !== null
}
