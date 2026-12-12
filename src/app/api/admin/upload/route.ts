import { isAdmin } from '@/lib/cms/require-admin'
import { handleImageUpload } from '@/lib/cms/media-upload'

export const dynamic = 'force-dynamic'

// Stores a photo already resized and encoded by the admin's browser
// (~1600px long side, high-quality JPEG) in the public R2 MEDIA bucket.
export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 })
  return handleImageUpload(request)
}
