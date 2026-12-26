// CMS data model. The admin edits these; public pages read them (from the
// Supabase-backed store, falling back to the seed built from site-data.ts).
import type { ExperienceFaqItem, ExperienceSpot } from '@/lib/experiences'

export interface CmsPhoto {
  id: string // stable unique id within an album
  src: string // delivery URL: Supabase public URL, or /assets/... for legacy & templates
  path?: string // Supabase Storage object path (for delete/replace); absent for legacy & templates
  alt: string
  wide: boolean // true = landscape (fills a 3:2 slot), false = portrait (2:3 slot)
  template?: boolean // true = placeholder image to be replaced by the photographer
  width?: number
  height?: number
  original?: string // uncropped source URL (for re-cropping); falls back to src
  crop?: CropArea // react-easy-crop area in percent (for re-opening the cropper)
}

export interface CropArea {
  x: number
  y: number
  width: number
  height: number
}

export interface CmsAlbum {
  slug: string
  title: string
  category: string
  year: string
  cover: string // cover delivery URL (cropped to 3:2)
  coverAlt: string
  coverPath?: string
  coverOriginal?: string // uncropped cover source (for re-cropping)
  coverCrop?: CropArea
  description: string
  hidden?: boolean // true = absent from the public portfolio; still editable in the admin (used by experience-page galleries)
  photos: CmsPhoto[] // ordered; 2-landscape + 6-portrait block structure enforced on save
}

export interface CmsBlogPost {
  slug: string
  title: string
  tag: string
  readTime: string
  author: string
  image: string
  imagePath?: string
  imageOriginal?: string
  imageCrop?: CropArea
  imageAlt?: string
  excerpt: string
  body: string // HTML produced by the editor (legacy seed posts are markdown)
  bodyFormat: 'html' | 'markdown'
  metaDescription?: string
  keyword?: string
  updatedAt?: string
  publishedAt?: string // first publication, kept when a later update moves updatedAt
  draft?: boolean
}

// Optional per-experience override, keyed by the slug of src/lib/experiences.ts.
// Every entry and every field is optional: an absent key means the hardcoded
// values of the experience apply unchanged (no migration, seed untouched).
export interface CmsExperienceOverride {
  galleryAlbumSlug?: string // CMS album feeding the gallery and the card-cover fallback
  cardImage?: string // card visual already cropped 3:2 (/experiences cards + More Experiences)
  cardImagePath?: string // R2 object path (same role as CmsPhoto.path)
  cardImageOriginal?: string // uncropped source for re-cropping (same role as CmsPhoto.original)
  cardImageCrop?: CropArea // react-easy-crop area in percent (for re-opening the cropper)
  cardImageAlt?: string // SEO alt of the card
  cardImageAltFor?: string // full picture of the fallback cover this alt describes: another one brings its own alt
  ogImage?: string // OG + JSON-LD image; falls back to cardImage, then the hardcoded ogImage
  // Text overrides: a present, non-empty value replaces the hardcoded field.
  name?: string
  badge?: string
  h1?: string
  heroSubtitle?: string
  cardTagline?: string
  titleTag?: string
  metaDescription?: string
  introH2?: string
  introParagraphs?: string[]
  galleryH2?: string
  gallerySubtitle?: string
  spotsH2?: string
  // Lists replace the hardcoded ones entirely; an empty list hides the section.
  spots?: ExperienceSpot[]
  faq?: ExperienceFaqItem[]
  faqH2?: string
  // Page-specific gallery: when present and non-empty, it feeds the public
  // gallery INSTEAD of the linked album, so crops here never touch the portfolio.
  galleryPhotos?: CmsPhoto[]
  // True for experiences created from the admin (slug absent from the seed).
  custom?: boolean
  // Admin-created experiences start as drafts: while true, the page is not public
  // anywhere (no page, no card, not in the sitemap). Ignored on the seed pages.
  draft?: boolean
}

// Sent by the admin with every save. Raise it when content.json starts to hold something
// that an admin page left open since before the update would erase: its saves are then
// refused until it is reloaded.
export const ADMIN_FORMAT_HEADER = 'x-admin-format'
export const ADMIN_FORMAT = '2'

export interface CmsContent {
  albums: CmsAlbum[]
  posts: CmsBlogPost[]
  experiences?: Record<string, CmsExperienceOverride>
  // Display order of the experiences (slugs), set by dragging the cards in the
  // admin. Absent: the order of src/lib/experiences.ts, then the created ones.
  experienceOrder?: string[]
  version: number
}
