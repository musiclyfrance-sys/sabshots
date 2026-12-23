// Merges the seed experience with its admin override into the effective
// experience the public pages render. Pure module (no 'use client', no server
// imports): the server pages and the admin client share the exact same logic.
import type { Experience, ExperiencePhoto } from '@/lib/experiences'
import type { CmsExperienceOverride } from '@/lib/cms/types'

// True when the override carries a non-empty page-specific gallery; it then
// feeds the public gallery INSTEAD of the linked album, so crops made for the
// experience page never touch the portfolio albums.
export function hasCustomGallery(o: CmsExperienceOverride | null | undefined): boolean {
  return !!o?.galleryPhotos?.length
}

// A present, non-empty override value replaces the hardcoded field.
function pick(overrideValue: string | undefined, seedValue: string): string {
  return overrideValue?.trim() ? overrideValue : seedValue
}

// Returns the effective experience for `slug`: the seed merged with its
// override, a full synthetic experience for admin-created ones (override.custom
// with no seed), or null when the slug exists nowhere.
export function mergeExperience(
  seed: Experience | undefined,
  override: CmsExperienceOverride | null | undefined,
  slug: string
): Experience | null {
  const o = override ?? undefined
  const customGallery = hasCustomGallery(o)
  const customPhotos: ExperiencePhoto[] | undefined = customGallery
    ? o?.galleryPhotos?.map((p) => ({ src: p.src, alt: p.alt }))
    : undefined

  if (seed) {
    return {
      ...seed,
      name: pick(o?.name, seed.name),
      badge: pick(o?.badge, seed.badge),
      h1: pick(o?.h1, seed.h1),
      heroSubtitle: pick(o?.heroSubtitle, seed.heroSubtitle),
      cardTagline: pick(o?.cardTagline, seed.cardTagline),
      titleTag: pick(o?.titleTag, seed.titleTag),
      metaDescription: pick(o?.metaDescription, seed.metaDescription),
      introH2: pick(o?.introH2, seed.introH2),
      galleryH2: pick(o?.galleryH2, seed.galleryH2),
      gallerySubtitle: pick(o?.gallerySubtitle, seed.gallerySubtitle),
      introParagraphs: o?.introParagraphs?.length ? o.introParagraphs : seed.introParagraphs,
      // A custom gallery replaces the album: the page's existing "no album slug,
      // use galleryPhotos" logic then applies unchanged.
      galleryAlbumSlug: customGallery ? undefined : o?.galleryAlbumSlug ?? seed.galleryAlbumSlug,
      galleryPhotos: customGallery ? customPhotos : seed.galleryPhotos,
    }
  }

  // No seed: only an admin-created experience (custom, with a name) exists.
  const name = o?.custom ? o.name?.trim() : undefined
  if (!o || !name) return null
  const h1 = o.h1?.trim() || `${name} Photoshoot in Paris`
  return {
    slug,
    name,
    cardTagline: o.cardTagline?.trim() || '',
    badge: o.badge?.trim() || name,
    h1,
    titleTag: o.titleTag?.trim() || h1,
    keyword: `${name} photoshoot`,
    metaDescription: o.metaDescription?.trim() || o.cardTagline?.trim() || o.heroSubtitle?.trim() || '',
    heroSubtitle: o.heroSubtitle?.trim() || '',
    secondaryCta: { href: '/portfolio', label: 'View Portfolio' },
    introH2: o.introH2?.trim() || '',
    introParagraphs: o.introParagraphs ?? [],
    introButtons: [],
    spotsH2: '',
    spots: [],
    galleryH2: o.galleryH2?.trim() || `Recent ${name} Photoshoots in Paris`,
    gallerySubtitle: o.gallerySubtitle?.trim() || '',
    galleryAlbumSlug: customGallery ? undefined : o.galleryAlbumSlug,
    galleryPhotos: customGallery ? customPhotos : undefined,
    faq: [],
    ogImage: o.ogImage || o.cardImage || '/seo/og-image.jpg',
  }
}
