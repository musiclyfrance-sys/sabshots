import { notFound } from 'next/navigation'
import ExperiencePageView from '@/components/experience/ExperiencePageView'
import { EXPERIENCES } from '@/lib/experiences'
import {
  getEffectiveExperience,
  getEffectiveExperiences,
  getExperienceOverride,
  resolveExperienceCard,
} from '@/lib/cms/public-data'

export const dynamicParams = true

export async function generateStaticParams() {
  // Admin-created experiences live in R2: when it cannot be read at build time,
  // fall back to the seed slugs alone instead of failing the build (the custom
  // pages are then rendered on demand thanks to dynamicParams).
  try {
    const experiences = await getEffectiveExperiences()
    return experiences.map((e) => ({ slug: e.slug }))
  } catch {
    return EXPERIENCES.map((e) => ({ slug: e.slug }))
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const exp = await getEffectiveExperience(slug)
  if (!exp) return { title: 'Not Found' }
  // The OG image follows the admin override (override.ogImage, then the
  // override card image), falling back to the hardcoded one.
  const override = await getExperienceOverride(slug)
  const { ogImage } = resolveExperienceCard(exp, override, null)
  return {
    title: `SabShots | ${exp.titleTag}`,
    description: exp.metaDescription,
    keywords: [exp.keyword, 'Paris photographer', 'Paris photography'],
    alternates: { canonical: `/experiences/${slug}` },
    openGraph: {
      type: 'website',
      siteName: 'SabShots',
      url: `https://www.sabshots.com/experiences/${slug}`,
      title: `SabShots | ${exp.titleTag}`,
      description: exp.metaDescription,
      images: [ogImage],
    },
  }
}

export default async function ExperiencePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const exp = await getEffectiveExperience(slug)
  if (!exp) notFound()
  return <ExperiencePageView exp={exp} />
}
