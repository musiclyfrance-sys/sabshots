// Merges the seed experiences with their admin overrides into the effective
// experiences the public pages render. Pure module (no 'use client', no server
// imports): the server pages and the admin client share the exact same logic.
import { EXPERIENCES, type Experience, type ExperiencePhoto } from '@/lib/experiences'
import type { CmsAlbum, CmsContent, CmsExperienceOverride, CmsPhoto } from '@/lib/cms/types'

// Gallery photo of an experience page: shown in landscape (3:2) unless it was
// switched to portrait (2:3) in the admin.
export interface GalleryPhoto extends ExperiencePhoto {
  portrait?: boolean
}

// An experience as the pages render it. coverAlbumSlug is the album whose cover
// illustrates the card. Unlike galleryAlbumSlug, it stays set when the page has
// its own photos, so cropping a gallery photo never changes the card.
export interface EffectiveExperience extends Experience {
  faqH2: string
  galleryPhotos?: GalleryPhoto[]
  coverAlbumSlug?: string
}

export interface ExperienceEntry {
  slug: string
  exp: EffectiveExperience
  override: CmsExperienceOverride | undefined
  isCustom: boolean // created from the admin (no seed)
  isDraft: boolean // not public yet
}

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

// What the texts built from a page name are about: "Pont Neuf", "Pont Neuf Photoshoot",
// "Pont Neuf Photographer" and "Pont Neuf Session in Paris" all give "Pont Neuf", so a
// text does not read "Photoshoot Photoshoot" or "Session Sessions".
export function photoshootSubject(name: string): string {
  return name.replace(/\s+(((photo[ -]?)?(shoots?|sessions?)|photos|photograph(y|ers?))(\s+(in\s+)?paris)?|in\s+paris)$/i, '')
}

export const faqTitle = (name: string) => `${photoshootSubject(name)} Photoshoot Questions`

// Returns the effective experience for `slug`: the seed merged with its
// override, a full synthetic experience for admin-created ones (override.custom
// with no seed), or null when the slug exists nowhere.
export function mergeExperience(
  seed: Experience | undefined,
  override: CmsExperienceOverride | null | undefined,
  slug: string
): EffectiveExperience | null {
  const o = override ?? undefined
  const customGallery = hasCustomGallery(o)
  const customPhotos: GalleryPhoto[] | undefined = customGallery
    ? o?.galleryPhotos?.map((p) => ({ src: p.src, alt: p.alt, ...(p.wide ? {} : { portrait: true }) }))
    : undefined

  if (seed) {
    const linkedAlbum = o?.galleryAlbumSlug ?? seed.galleryAlbumSlug
    const name = pick(o?.name, seed.name)
    return {
      ...seed,
      name,
      badge: pick(o?.badge, seed.badge),
      h1: pick(o?.h1, seed.h1),
      heroSubtitle: pick(o?.heroSubtitle, seed.heroSubtitle),
      cardTagline: pick(o?.cardTagline, seed.cardTagline),
      titleTag: pick(o?.titleTag, seed.titleTag),
      metaDescription: pick(o?.metaDescription, seed.metaDescription),
      introH2: pick(o?.introH2, seed.introH2),
      introParagraphs: o?.introParagraphs?.length ? o.introParagraphs : seed.introParagraphs,
      galleryH2: pick(o?.galleryH2, seed.galleryH2),
      gallerySubtitle: pick(o?.gallerySubtitle, seed.gallerySubtitle),
      spotsH2: pick(o?.spotsH2, seed.spotsH2),
      spots: o?.spots ?? seed.spots,
      faq: o?.faq ?? seed.faq,
      faqH2: pick(o?.faqH2, seed.faqH2 ?? faqTitle(name)),
      // A custom gallery replaces the album: the page's existing "no album slug,
      // use galleryPhotos" logic then applies unchanged.
      galleryAlbumSlug: customGallery ? undefined : linkedAlbum,
      galleryPhotos: customGallery ? customPhotos : seed.galleryPhotos,
      coverAlbumSlug: linkedAlbum,
    }
  }

  // No seed: only an admin-created experience (custom, with a name) exists. Every
  // field left empty gets a neutral text built from the name, so the page never
  // shows a hole; the intro, spots and FAQ sections stay hidden until filled.
  const name = o?.custom ? o.name?.trim() : undefined
  if (!o || !name) return null
  const subject = photoshootSubject(name).replace(/^the\s+/i, '') // "Your Pantheon Photographer"
  const h1 = pick(o.h1, `${subject} Photoshoot in Paris`)
  return {
    slug,
    name,
    cardTagline: pick(o.cardTagline, 'A relaxed private session with a Paris photographer.'),
    badge: pick(o.badge, `${subject} Sessions`),
    h1,
    titleTag: pick(o.titleTag, h1),
    keyword: `${subject} photoshoot`,
    metaDescription: pick(
      o.metaDescription,
      `Book your ${subject} photoshoot in Paris with SabShots: guided posing, a relaxed pace, and all your photos delivered the same day in a private gallery.`
    ),
    heroSubtitle: pick(o.heroSubtitle, 'A relaxed private session with a Paris photographer who plans every angle for you.'),
    secondaryCta: { href: '/portfolio', label: 'View Portfolio' },
    introH2: pick(o.introH2, `Your ${subject} Photographer in Paris`),
    introParagraphs: o.introParagraphs ?? [],
    introButtons: [],
    spotsH2: pick(o.spotsH2, `Where Are the Best Photo Spots for Your ${subject} Photoshoot?`),
    spots: o.spots ?? [],
    galleryH2: pick(o.galleryH2, `Recent ${subject} Photoshoots in Paris`),
    gallerySubtitle: pick(o.gallerySubtitle, 'A look at real sessions I have photographed in Paris.'),
    galleryAlbumSlug: customGallery ? undefined : o.galleryAlbumSlug,
    galleryPhotos: customGallery ? customPhotos : undefined,
    faq: o.faq ?? [],
    faqH2: pick(o.faqH2, faqTitle(name)),
    ogImage: o.ogImage || o.cardImage || '/seo/og-image.jpg',
    coverAlbumSlug: o.galleryAlbumSlug,
  }
}

// Photo illustrating the card of an experience while the page has no cover of its
// own: the cover of its linked album, otherwise the first photo of its gallery.
// `album` is the one named by exp.coverAlbumSlug. `picture` is the full picture behind
// it, the same however it is cropped: it stays on the server and in the admin.
export function fallbackCover(
  exp: EffectiveExperience,
  o: CmsExperienceOverride | null | undefined,
  album: CmsAlbum | null | undefined
): (ExperiencePhoto & { picture: string }) | null {
  if (album?.cover) return { src: album.cover, alt: album.coverAlt, picture: album.coverOriginal || album.cover }
  const firstOfAlbum = exp.galleryAlbumSlug ? album?.photos[0] : undefined
  const first: Pick<CmsPhoto, 'src' | 'alt' | 'original'> | undefined =
    firstOfAlbum ?? (hasCustomGallery(o) ? o?.galleryPhotos?.[0] : exp.galleryPhotos?.[0])
  return first ? { src: first.src, alt: first.alt, picture: first.original || first.src } : null
}

// Alt text written on the page for its cover. Without a cover of its own, the text goes
// with the picture it was written for: it does not describe the next one.
export function writtenCoverAlt(o: CmsExperienceOverride | null | undefined, picture: string | undefined): string | undefined {
  const outdated = !o?.cardImage && o?.cardImageAltFor && o.cardImageAltFor !== picture
  return outdated ? undefined : o?.cardImageAlt
}

// Every experience, in display order: the order chosen in the admin when there is
// one, otherwise the seed pages followed by the admin-created ones. A slug missing
// from the chosen order comes last, an unknown slug in it is ignored.
export function listExperiences(
  content: Pick<CmsContent, 'experiences' | 'experienceOrder'>
): ExperienceEntry[] {
  const overrides = content.experiences ?? {}
  const seeds = new Map(EXPERIENCES.map((e) => [e.slug, e]))
  const slugs = [...seeds.keys(), ...Object.keys(overrides).filter((slug) => !seeds.has(slug))]
  const entries: ExperienceEntry[] = []
  for (const slug of slugs) {
    const seed = seeds.get(slug)
    const override = overrides[slug]
    const exp = mergeExperience(seed, override, slug)
    if (exp) entries.push({ slug, exp, override, isCustom: !seed, isDraft: !seed && override?.draft === true })
  }
  const order = content.experienceOrder ?? []
  const rank = new Map(order.map((slug, i) => [slug, i]))
  const position = (entry: ExperienceEntry) => rank.get(entry.slug) ?? order.length
  return entries.sort((a, b) => position(a) - position(b))
}
