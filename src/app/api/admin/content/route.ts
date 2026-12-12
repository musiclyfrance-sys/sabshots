import { revalidatePath } from 'next/cache'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { getContent, saveContent } from '@/lib/cms/store'
import { isAdmin } from '@/lib/cms/require-admin'
import type { CmsContent } from '@/lib/cms/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 })
  return Response.json(await getContent())
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 })

  let content: CmsContent
  try {
    content = await request.json()
  } catch {
    return Response.json({ error: 'JSON invalide' }, { status: 400 })
  }
  if (!content || !Array.isArray(content.albums) || !Array.isArray(content.posts)) {
    return Response.json({ error: 'Contenu invalide' }, { status: 400 })
  }

  try {
    await saveContent(content)
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }

  // Refresh the public pages that read this content.
  for (const path of ['/', '/portfolio', '/blog', '/sitemap.xml']) revalidatePath(path)
  revalidatePath('/portfolio/[slug]', 'page')
  revalidatePath('/blog/[slug]', 'page')
  await purgeEdgeCache()

  return Response.json({ ok: true })
}

// Workers Cache keeps public pages at the edge for up to 5 minutes. Purge it so
// a change saved in the admin is visible right away.
async function purgeEdgeCache(): Promise<void> {
  try {
    const { ctx } = await getCloudflareContext({ async: true })
    const cache = (ctx as unknown as { cache?: { purge(o: { purgeEverything: boolean }): Promise<unknown> } }).cache
    await cache?.purge({ purgeEverything: true })
  } catch {
    // Pages still refresh on their own within 5 minutes.
  }
}
