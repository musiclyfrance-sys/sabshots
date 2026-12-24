// Slows down password guessing on the admin login: a few tries per minute for
// each internet connection. The count is kept by Cloudflare (LOGIN_LIMIT in
// wrangler.jsonc); nothing is stored here, and the photo delivery tool has its
// own separate protection.
import { getCloudflareContext } from '@opennextjs/cloudflare'

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>
}

// One IPv6 connection owns a whole /64 block (the first four groups), so the
// block is counted rather than each of its addresses.
export function connectionKey(address: string): string {
  // IPv4, on its own or written at the end of an IPv6 address.
  if (address.includes('.')) return address.slice(address.lastIndexOf(':') + 1)
  const [head, tail] = address.split('::')
  const start = head ? head.split(':') : []
  const end = tail ? tail.split(':') : []
  const zeros = tail === undefined ? [] : Array<string>(8 - start.length - end.length).fill('0')
  return [...start, ...zeros, ...end].slice(0, 4).join(':')
}

export async function isLoginAllowed(request: Request): Promise<boolean> {
  try {
    const { env } = await getCloudflareContext({ async: true })
    const { LOGIN_LIMIT } = env as unknown as { LOGIN_LIMIT?: RateLimiter }
    if (!LOGIN_LIMIT) throw new Error('LOGIN_LIMIT is not bound to this Worker')
    const address = request.headers.get('cf-connecting-ip') ?? 'unknown'
    const { success } = await LOGIN_LIMIT.limit({ key: connectionKey(address) })
    return success
  } catch (error) {
    // The password is still checked: never lock the owner out because the
    // counter is unavailable.
    console.error('login limit unavailable', error)
    return true
  }
}
