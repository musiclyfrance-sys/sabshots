import NavBar from '@/components/NavBar'
import Footer from '@/components/Footer'
import CtaSection from '@/components/CtaSection'
import ProcessSection from '@/components/ProcessSection'
import ExperienceHero from '@/components/experience/ExperienceHero'
import ExperienceIntro from '@/components/experience/ExperienceIntro'
import ExperienceGallery from '@/components/experience/ExperienceGallery'
import ExperienceSpots from '@/components/experience/ExperienceSpots'
import ExperienceFaq from '@/components/experience/ExperienceFaq'
import MoreExperiences from '@/components/experience/MoreExperiences'
import type { EffectiveExperience } from '@/lib/experience-merge'
import {
  getEffectiveExperiences,
  getExperienceOverride,
  getGalleryAlbum,
  resolveExperienceCard,
} from '@/lib/cms/public-data'

// The texts are editable in the admin, so a "<" must never close the script tag.
const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') })

// Full body of an experience page, shared by the public route and by the admin
// preview of a page that is not published yet.
export default async function ExperiencePageView({ exp }: { exp: EffectiveExperience }) {
  const { slug } = exp

  // Gallery photos: the merged experience already resolved the admin override.
  // A page-specific gallery cleared galleryAlbumSlug, so all its photos scroll;
  // an album-fed gallery keeps showing the first six photos of the album.
  const override = await getExperienceOverride(slug)
  let galleryPhotos = exp.galleryPhotos ?? []
  const galleryAlbumSlug = exp.galleryAlbumSlug
  if (galleryAlbumSlug) {
    const album = await getGalleryAlbum(galleryAlbumSlug)
    if (album && album.images.length > 0) {
      galleryPhotos = album.images.slice(0, 6).map((img) => ({ src: img.src, alt: img.alt }))
    }
  }

  // Sibling experiences for the cross-link grid (next three, cyclic, over the
  // public list so admin-created pages appear too). Card images follow each
  // sibling's own cover, then its linked album cover.
  const all = await getEffectiveExperiences()
  const index = all.findIndex((e) => e.slug === slug)
  const siblings = [1, 2, 3].map((offset) => all[(index + offset) % all.length])
  const siblingCards = await Promise.all(
    siblings.map(async (s) => {
      const sOverride = await getExperienceOverride(s.slug)
      const albumCover = s.coverAlbumSlug ? await getGalleryAlbum(s.coverAlbumSlug) : null
      const media = resolveExperienceCard(s, sOverride, albumCover)
      return {
        href: `/experiences/${s.slug}`,
        name: s.name,
        image: media.image,
        imageAlt: media.imageAlt,
      }
    })
  )

  // Same effective OG image as the page metadata, reused by the JSON-LD below.
  const { ogImage } = resolveExperienceCard(exp, override, null)

  const base = 'https://www.sabshots.com'
  const abs = (src: string) => (src.startsWith('http') ? src : `${base}${src}`)

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: exp.h1,
    serviceType: exp.keyword,
    description: exp.metaDescription,
    url: `${base}/experiences/${slug}`,
    image: abs(ogImage),
    areaServed: { '@type': 'City', name: 'Paris' },
    provider: {
      '@type': 'LocalBusiness',
      '@id': `${base}/#business`,
      name: 'SabShots',
      url: base,
    },
  }
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: exp.faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: base },
      { '@type': 'ListItem', position: 2, name: 'Experiences', item: `${base}/experiences` },
      { '@type': 'ListItem', position: 3, name: exp.name, item: `${base}/experiences/${slug}` },
    ],
  }

  return (
    <main
      className="relative overflow-hidden"
      style={{ background: 'rgb(247, 248, 253)', color: 'rgb(1, 1, 1)' }}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceJsonLd)} />
      {exp.faq.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqJsonLd)} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbJsonLd)} />
      <NavBar />
      <ExperienceHero
        badge={exp.badge}
        title={exp.h1}
        subtitle={exp.heroSubtitle}
        secondaryHref={exp.secondaryCta.href}
        secondaryLabel={exp.secondaryCta.label}
      />
      <ExperienceGallery title={exp.galleryH2} subtitle={exp.gallerySubtitle} photos={galleryPhotos} />
      {exp.introParagraphs.length > 0 && (
        <ExperienceIntro h2={exp.introH2} paragraphs={exp.introParagraphs} buttons={exp.introButtons} />
      )}
      {exp.spots.length > 0 && <ExperienceSpots h2={exp.spotsH2} spots={exp.spots} />}
      <ProcessSection />
      {exp.faq.length > 0 && (
        <ExperienceFaq
          title={exp.faqH2}
          subtitle="The answers clients ask for before booking this experience."
          items={exp.faq}
        />
      )}
      <MoreExperiences cards={siblingCards} />
      <CtaSection />
      <Footer />
    </main>
  )
}
