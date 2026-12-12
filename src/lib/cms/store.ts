// Content store backed by Cloudflare R2 (a single content.json object in the
// private DATA bucket). Reads fall back to the seed (built from site-data.ts) when
// storage is unavailable or empty, so the public site never breaks.
import type { CmsContent } from './types'
import { seedContent } from './seed'
import { CONTENT_KEY, readDataJson, writeDataJson } from './storage'

async function readStored(): Promise<CmsContent | null> {
  try {
    const parsed = await readDataJson<CmsContent>(CONTENT_KEY)
    if (!parsed || !Array.isArray(parsed.albums)) return null
    return parsed
  } catch {
    return null
  }
}

export async function getContent(): Promise<CmsContent> {
  return (await readStored()) ?? seedContent()
}

export async function saveContent(content: CmsContent): Promise<void> {
  await writeDataJson(CONTENT_KEY, content)
}

export async function hasStoredContent(): Promise<boolean> {
  return (await readStored()) !== null
}
