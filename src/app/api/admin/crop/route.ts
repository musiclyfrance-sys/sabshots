import { isAdmin } from '@/lib/cms/require-admin'
import { handleImageUpload } from '@/lib/cms/media-upload'

export const dynamic = 'force-dynamic'

// Stores a manual crop baked in the admin's browser (react-easy-crop + canvas).
// The original photo is never altered, so it stays re-croppable.
export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 })
  return handleImageUpload(request, 'crops')
}
