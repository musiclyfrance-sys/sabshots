// Adapters the public pages use to read CMS content (from R2, falling back
// to the seed). React `cache` dedupes the fetch within a single render/request.
import { cache } from 'react'
import { getContent } from './store'
import type { CmsAlbum, CmsBlogPost, CmsExperienceOverride } from './types'
import { fallbackCover, listExperiences, writtenCoverAlt, type EffectiveExperience } from '@/lib/experience-merge'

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
// so every experience gallery stays editable in the admin. The album comes as it is
// stored, uncropped pictures included: never hand it whole to a client component.
export const getGalleryAlbum = cache(
  async (slug: string): Promise<CmsAlbum | null> => {
    const { albums } = await getContent()
    return albums.find((a) => a.slug === slug) ?? null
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

// Public experiences in display order: the seed pages merged with their overrides
// and the published admin-created ones. Drafts are excluded everywhere (list, pages,
// sitemap, cross-links), so an unfinished page cannot be read at its address.
export const getEffectiveExperiences = cache(async (): Promise<EffectiveExperience[]> => {
  const content = await getContent()
  return listExperiences(content).filter((e) => !e.isDraft).map((e) => e.exp)
})

export const getEffectiveExperience = cache(
  async (slug: string): Promise<EffectiveExperience | null> => {
    const experiences = await getEffectiveExperiences()
    return experiences.find((e) => e.slug === slug) ?? null
  }
)

// Admin preview only: also reaches drafts. The caller must check the session.
export async function getExperienceForPreview(slug: string): Promise<EffectiveExperience | null> {
  const content = await getContent()
  return listExperiences(content).find((e) => e.slug === slug)?.exp ?? null
}

export interface ExperienceCardMedia {
  image: string
  imageAlt: string
  ogImage: string
}

// Resolves the card visual of an experience: the cover set for the page, otherwise
// the one it falls back to (linked album, first gallery photo, then ogImage).
// `album` must be the COVER album (exp.coverAlbumSlug), which does not depend on
// whether the page has its own gallery photos. The OG image only follows a cover
// set for the page.
export function resolveExperienceCard(
  exp: EffectiveExperience,
  override: CmsExperienceOverride | null,
  album: CmsAlbum | null
): ExperienceCardMedia {
  const fallback = fallbackCover(exp, override, album) ?? { src: exp.ogImage, alt: exp.h1, picture: exp.ogImage }
  return {
    image: override?.cardImage || fallback.src,
    imageAlt: writtenCoverAlt(override, fallback.picture) || (override?.cardImage ? exp.h1 : fallback.alt),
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
