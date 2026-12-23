import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import ExperiencePageView from '@/components/experience/ExperiencePageView'
import { getExperienceForPreview } from '@/lib/cms/public-data'
import { isAdmin } from '@/lib/cms/require-admin'

export const dynamic = 'force-dynamic'

// Preview of the last saved version of an experience, drafts included. The
// session is checked here too: a draft must stay unreadable without it.
export default async function ExperiencePreview({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) redirect('/admin/login')
  const { slug } = await params
  const exp = await getExperienceForPreview(slug)
  if (!exp) notFound()

  return (
    <>
      <ExperiencePageView exp={exp} />
      <div
        style={{
          position: 'fixed', left: '12px', right: '12px', bottom: '16px', width: 'fit-content', margin: '0 auto', zIndex: 60,
          display: 'flex', alignItems: 'center', gap: '14px',
          padding: '12px 18px', borderRadius: '14px', background: 'rgb(17,17,19)', color: 'white',
          fontSize: '13px', lineHeight: '18px', boxShadow: '0 14px 34px -14px rgba(0,0,0,0.5)',
        }}
      >
        <span>Aperçu privé de la dernière version enregistrée.</span>
        <Link href={`/admin/experiences/${slug}`} style={{ color: 'white', fontWeight: 600, whiteSpace: 'nowrap' }}>
          Revenir à l’édition
        </Link>
      </div>
    </>
  )
}
