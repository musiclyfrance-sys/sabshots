// Adapters the public pages use to read CMS content (from R2, falling back
// to the seed). React `cache` dedupes the fetch within a single render/request.
import { cache } from 'react'
import { getContent } from './store'
import type { CmsAlbum, CmsBlogPost, CmsExperienceOverride } from './types'
import { EXPERIENCES, type Experience } from '@/lib/experiences'
import { mergeExperience } from '@/lib/experience-merge'

export interface PublicPhoto {
  src: string
  alt: string
  wide: boolean
}

export interface PublicAlbum {
  slug: string
  title: string
  category: string
  year: string
  image: string
  imageAlt: string
  description: string
  images: PublicPhoto[]
}

function toPublicAlbum(a: CmsAlbum): PublicAlbum {
  return {
    slug: a.slug,
    title: a.title,
    category: a.category,
    year: a.year,
    image: a.cover,
    imageAlt: a.coverAlt,
    description: a.description,
    images: a.photos.map((p) => ({
      src: p.src,
      alt: p.alt,
      wide: p.wide,
    })),
  }
}

// Public portfolio: hidden albums are excluded everywhere (grid, homepage,
// sitemap, /portfolio/[slug] pages).
export const getPortfolioItems = cache(async (): Promise<PublicAlbum[]> => {
  const { albums } = await getContent()
  return albums.filter((a) => !a.hidden).map(toPublicAlbum)
})

export const getPortfolioItem = cache(
  async (slug: string): Promise<PublicAlbum | null> => {
    const items = await getPortfolioItems()
    return items.find((a) => a.slug === slug) ?? null
  }
)

// Experience-page galleries: also reaches albums hidden from the portfolio,
// so every experience gallery stays editable in the admin.
export const getGalleryAlbum = cache(
  async (slug: string): Promise<PublicAlbum | null> => {
    const { albums } = await getContent()
    const album = albums.find((a) => a.slug === slug)
    return album ? toPublicAlbum(album) : null
  }
)

// Optional per-experience override (gallery album, card image, OG image).
// An absent entry means the hardcoded experience values apply unchanged.
export const getExperienceOverride = cache(
  async (slug: string): Promise<CmsExperienceOverride | null> => {
    const content = await getContent()
    return content.experiences?.[slug] ?? null
  }
)

// Effective experiences: the 12 seed ones (merged with their overrides), then
// the admin-created ones in insertion order.
export const getEffectiveExperiences = cache(async (): Promise<Experience[]> => {
  const content = await getContent()
  const overrides = content.experiences ?? {}
  const seedSlugs = new Set(EXPERIENCES.map((e) => e.slug))
  const experiences: Experience[] = []
  for (const seed of EXPERIENCES) {
    const merged = mergeExperience(seed, overrides[seed.slug], seed.slug)
    if (merged) experiences.push(merged)
  }
  for (const [slug, override] of Object.entries(overrides)) {
    if (seedSlugs.has(slug)) continue
    const merged = mergeExperience(undefined, override, slug)
    if (merged) experiences.push(merged)
  }
  return experiences
})

export const getEffectiveExperience = cache(
  async (slug: string): Promise<Experience | null> => {
    const experiences = await getEffectiveExperiences()
    return experiences.find((e) => e.slug === slug) ?? null
  }
)

export interface ExperienceCardMedia {
  image: string
  imageAlt: string
  ogImage: string
}

// Resolves the card visual of an experience, byte-for-byte compatible with the
// pre-override behavior when no override exists:
//   image = override.cardImage ?? effective album cover ?? galleryPhotos[0].src ?? ogImage
//   alt   = override.cardImageAlt ?? coverAlt ?? hardcoded alt
//   og    = override.ogImage ?? override.cardImage ?? hardcoded ogImage
// `album` must already be the EFFECTIVE album (override.galleryAlbumSlug ?? exp.galleryAlbumSlug).
export function resolveExperienceCard(
  exp: Experience,
  override: CmsExperienceOverride | null,
  album: PublicAlbum | null
): ExperienceCardMedia {
  const fallbackImage = album?.image || (exp.galleryPhotos?.[0]?.src ?? exp.ogImage)
  const fallbackAlt = album?.image ? album.imageAlt : (exp.galleryPhotos?.[0]?.alt ?? exp.h1)
  return {
    image: override?.cardImage || fallbackImage,
    imageAlt: override?.cardImageAlt || fallbackAlt,
    ogImage: override?.ogImage || override?.cardImage || exp.ogImage,
  }
}

// Public blog: drafts are excluded everywhere (list, homepage, sitemap, article
// pages), so an unpublished article cannot be read through its direct address.
// The admin reads the full content through its own API, never through this file.
export const getBlogPosts = cache(async (): Promise<CmsBlogPost[]> => {
  const { posts } = await getContent()
  return posts.filter((p) => !p.draft)
})

export const getBlogPost = cache(
  async (slug: string): Promise<CmsBlogPost | null> => {
    const posts = await getBlogPosts()
    return posts.find((p) => p.slug === slug) ?? null
  }
)
