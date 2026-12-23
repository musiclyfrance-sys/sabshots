import Link from 'next/link'
import Image from 'next/image'
import NavBar from '@/components/NavBar'
import Footer from '@/components/Footer'
import CtaSection from '@/components/CtaSection'
import FaqSection from '@/components/FaqSection'
import PageHero from '@/components/PageHero'
import { getEffectiveExperiences, getExperienceOverride, getGalleryAlbum, resolveExperienceCard } from '@/lib/cms/public-data'

export const metadata = {
  title: 'SabShots | Paris Photoshoot Experiences, Spots and Themes',
  description:
    'Explore Paris photoshoot experiences with SabShots: the Eiffel Tower, the Louvre, the Arc de Triomphe, Montmartre, surprise proposals, weddings and nights out.',
  alternates: { canonical: '/experiences' },
  openGraph: {
    type: 'website',
    siteName: 'SabShots',
    url: 'https://www.sabshots.com/experiences',
    title: 'SabShots | Paris Photoshoot Experiences, Spots and Themes',
    description:
      'Explore Paris photoshoot experiences with SabShots: the Eiffel Tower, the Louvre, the Arc de Triomphe, Montmartre, surprise proposals, weddings and nights out.',
    images: ['/seo/og-image.jpg'],
  },
}

const base = 'https://www.sabshots.com'

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: base },
    { '@type': 'ListItem', position: 2, name: 'Experiences', item: `${base}/experiences` },
  ],
}

export default async function ExperiencesPage() {
  // Effective experiences: the seed pages merged with their admin overrides
  // (texts included), followed by the experiences created from the admin.
  const experiences = await getEffectiveExperiences()

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Paris Photoshoot Experiences',
    itemListElement: experiences.map((e, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: e.h1,
      url: `${base}/experiences/${e.slug}`,
    })),
  }

  // Card images follow the admin override first, then the effective CMS album
  // covers (hidden albums included), so the main photo of each experience stays
  // editable from the admin.
  const cards = await Promise.all(
    experiences.map(async (e) => {
      const override = await getExperienceOverride(e.slug)
      const albumCover = e.coverAlbumSlug ? await getGalleryAlbum(e.coverAlbumSlug) : null
      const media = resolveExperienceCard(e, override, albumCover)
      return {
        slug: e.slug,
        name: e.name,
        tagline: e.cardTagline,
        image: media.image,
        imageAlt: media.imageAlt,
      }
    })
  )

  return (
    <main
      style={{
        background: 'rgb(240, 242, 248)',
        color: 'rgb(1,1,1)',
        fontFamily: 'Manrope, sans-serif',
        overflow: 'hidden',
      }}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, '\\u003c') }} />
      <NavBar />

      <PageHero
        badge="Experiences"
        title="Paris Photoshoot Experiences"
        subtitle="Pick a place or a moment, and I will build the session around it."
      />

      {/* SEO intro */}
      <section style={{ maxWidth: '820px', margin: '0 auto', padding: '0 28px 40px' }}>
        <p
          style={{
            fontSize: '17px',
            fontWeight: 300,
            lineHeight: '27px',
            color: 'rgb(60,60,60)',
            margin: 0,
            textAlign: 'center',
          }}
        >
          Every great Paris photography session starts with the right setting. As a Paris
          photographer, I shoot each of these experiences week after week: the Eiffel
          Tower, the Louvre, the Arc de Triomphe above the Champs-Elysees, quiet lanes
          in Montmartre and Le Marais, surprise proposals, weddings, and nights out.
          Choose yours below, and I will handle the route and every detail.
        </p>
      </section>

      {/* Experience cards grid */}
      <section style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 12px 60px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '20px',
          }}
        >
          {cards.map((card, i) => (
            <Link
              key={card.slug}
              href={`/experiences/${card.slug}`}
              className={`reveal ${['', 'reveal-delay-1', 'reveal-delay-2'][i % 3]}`}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <article
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
                style={{
                  backgroundColor: 'rgb(255,255,255)',
                  borderRadius: '34px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  height: '100%',
                }}
              >
                <div style={{ width: '100%', height: '220px', position: 'relative', backgroundColor: 'rgb(220,222,228)' }}>
                  <Image
                    src={card.image}
                    alt={card.imageAlt}
                    fill
                    style={{ objectFit: 'cover' }}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '16px 20px 18px' }}>
                  <h2 style={{ fontSize: '17px', fontWeight: 500, color: 'rgb(1,1,1)', margin: 0 }}>{card.name}</h2>
                  <p style={{ fontSize: '14px', fontWeight: 300, lineHeight: '20px', color: 'rgb(124,124,124)', margin: 0 }}>
                    {card.tagline}
                  </p>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </section>

      <FaqSection />
      <CtaSection />
      <Footer />
    </main>
  )
}
