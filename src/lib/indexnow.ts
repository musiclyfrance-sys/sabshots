// IndexNow, first half: works out which public pages a save changed and adds them
// to a waiting list. The Worker's hourly job (indexnow-queue.ts) then tells Bing and
// the search engines that share the protocol, so the pages are crawled again without
// waiting. Bing feeds Copilot and is one of the indexes ChatGPT search relies on.
// Only public pages are ever listed here: nothing under /transfer or /admin.
import type { CmsContent } from '@/lib/cms/types'
import { readDataJsonVersioned, writeDataJsonIfUnchanged } from '@/lib/cms/storage'
import { fallbackCover, listExperiences } from '@/lib/experience-merge'
import { INDEXNOW_HOST, INDEXNOW_PENDING_KEY, isPublicUrl, type PendingUrls } from './indexnow-queue'

const SITE = `https://${INDEXNOW_HOST}`

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// Lists the public URLs whose content differs between two versions of the CMS
// content. Drafts and hidden albums are not public, so they never count on their
// own; a page that disappears is listed too, so it gets dropped from the index.
export function changedPublicUrls(before: CmsContent, after: CmsContent): string[] {
  const paths = new Set<string>()

  // Articles
  const published = (c: CmsContent) => c.posts.filter((p) => !p.draft)
  const oldPosts = new Map(published(before).map((p) => [p.slug, p]))
  const newPosts = new Map(published(after).map((p) => [p.slug, p]))
  for (const slug of new Set([...oldPosts.keys(), ...newPosts.keys()])) {
    if (!same(oldPosts.get(slug), newPosts.get(slug))) paths.add(`/blog/${slug}`)
  }
  const postCards = (c: CmsContent) =>
    published(c).map((p) => [p.slug, p.title, p.tag, p.readTime, p.excerpt, p.image, p.imageAlt])
  if (!same(postCards(before), postCards(after))) paths.add('/blog')

  // Albums
  const visible = (c: CmsContent) => c.albums.filter((a) => !a.hidden)
  const oldAlbums = new Map(visible(before).map((a) => [a.slug, a]))
  const newAlbums = new Map(visible(after).map((a) => [a.slug, a]))
  for (const slug of new Set([...oldAlbums.keys(), ...newAlbums.keys()])) {
    if (!same(oldAlbums.get(slug), newAlbums.get(slug))) paths.add(`/portfolio/${slug}`)
  }
  const albumCards = (c: CmsContent) =>
    visible(c).map((a) => [a.slug, a.title, a.category, a.year, a.cover, a.coverAlt])
  if (!same(albumCards(before), albumCards(after))) paths.add('/portfolio')

  // Homepage: the first six albums and the three latest articles.
  const home = (c: CmsContent) => [albumCards(c).slice(0, 6), postCards(c).slice(0, 3)]
  if (!same(home(before), home(after))) paths.add('/')

  // Experiences: a page changes with its own settings or with the first six photos
  // of its linked album (hidden albums included, unless the page has its own
  // photos). The list changes with any card, including the order of the cards.
  const publicExperiences = (c: CmsContent) => listExperiences(c).filter((e) => !e.isDraft)
  const album = (c: CmsContent, slug: string | undefined) =>
    slug ? c.albums.find((a) => a.slug === slug) : undefined
  const experiencePages = (c: CmsContent) =>
    new Map(publicExperiences(c).map((e) => [
      e.slug,
      [e.exp, e.override, album(c, e.exp.galleryAlbumSlug)?.photos.slice(0, 6).map((p) => [p.src, p.alt])],
    ]))
  const oldExperiences = experiencePages(before)
  const newExperiences = experiencePages(after)
  for (const slug of new Set([...oldExperiences.keys(), ...newExperiences.keys()])) {
    if (!same(oldExperiences.get(slug), newExperiences.get(slug))) paths.add(`/experiences/${slug}`)
  }
  const experienceCards = (c: CmsContent) =>
    publicExperiences(c).map((e) => [
      e.slug, e.exp.name, e.exp.cardTagline, e.exp.h1, e.override?.cardImage, e.override?.cardImageAlt,
      fallbackCover(e.exp, e.override, album(c, e.exp.coverAlbumSlug)),
    ])
  if (!same(experienceCards(before), experienceCards(after))) paths.add('/experiences')

  return [...paths].map((path) => `${SITE}${path}`)
}

// Adds the changed pages to the waiting list, stamped with the time of the change.
// Never throws: a failed notification must not affect the save that triggered it
// (the pages are still found through the sitemap).
export async function queueForIndexNow(urls: string[], now: Date = new Date()): Promise<void> {
  const changed = urls.filter(isPublicUrl)
  if (changed.length === 0) return
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const stored = await readDataJsonVersioned<PendingUrls>(INDEXNOW_PENDING_KEY)
      const before = stored?.value
      const pending: PendingUrls = before && typeof before === 'object' && !Array.isArray(before) ? { ...before } : {}
      for (const url of changed) pending[url] = now.toISOString()
      // Conditional write: retried if another save updated the list in between.
      const written = await writeDataJsonIfUnchanged(INDEXNOW_PENDING_KEY, pending, stored ? stored.version : null)
      if (written !== null) return
    }
    console.warn('indexnow: waiting list busy, pages not added')
  } catch (e) {
    console.warn('indexnow: pages not added to the waiting list,', (e as Error).message)
  }
}
