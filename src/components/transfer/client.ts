// Browser helpers of the client gallery (/transfer/<code>).

export type Variant = 'thumb' | 'view' | 'orig'

export function photoUrl(code: string, idx: number, variant: Variant, download = false): string {
  return `/api/t/${code}/p/${idx}/${variant}${download ? '?dl=1' : ''}`
}

export function zipUrl(code: string, part: number): string {
  return `/api/t/${code}/zip/${part}`
}

// ZIP of the photos chosen in the gallery (at most 100 per file).
export function zipSelectionUrl(code: string, ids: number[]): string {
  return `/api/t/${code}/zip/sel?i=${ids.join(',')}`
}

// Activity shown to Yassir in the admin (opened, saved, review clicked...).
export function track(code: string, type: string, meta?: string, lang?: string): void {
  try {
    void fetch(`/api/t/${code}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, meta, lang }),
      keepalive: true,
    }).catch(() => {})
  } catch {
    // Tracking must never break the page.
  }
}

// share: iPhone and iPad, photos go to the Photos app through the share sheet.
// download: Android, photos are downloaded one by one and appear in the gallery.
// zip: computers, photos come in ZIP files.
export type DeviceMode = 'share' | 'download' | 'zip'

export function canShareFiles(): boolean {
  try {
    if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false
    const probe = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'probe.jpg', { type: 'image/jpeg' })
    return navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

// Decided once per visit, so the page never switches mode while it is open.
let detected: DeviceMode | null = null

export function detectMode(): DeviceMode {
  if (detected) return detected
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
  if (ios && canShareFiles()) detected = 'share'
  else if (/Android/i.test(ua)) detected = 'download'
  else detected = 'zip'
  return detected
}

export async function fetchPhotoFile(code: string, idx: number, name: string): Promise<File> {
  const res = await fetch(photoUrl(code, idx, 'orig'))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const blob = await res.blob()
  return new File([blob], name, { type: 'image/jpeg' })
}

// A short buzz on success, on phones that support it (Android).
export function haptic(): void {
  try {
    navigator.vibrate?.(12)
  } catch {
    // Not available: nothing to do.
  }
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// Runs fn on every item with at most `limit` calls at the same time, keeping order.
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

export function triggerDownload(url: string): void {
  const a = document.createElement('a')
  a.href = url
  a.download = ''
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

export function sizeLabel(lang: string, bytes: number): string {
  const units = lang === 'fr' ? ['Ko', 'Mo', 'Go'] : ['KB', 'MB', 'GB']
  const nf = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 })
  if (bytes <= 0) return `0 ${units[1]}`
  if (bytes >= 1e9) return `${nf.format(bytes / 1e9)} ${units[2]}`
  // One decimal under 100 MB, like the size shown on each photo (3,9 Mo).
  if (bytes >= 1e6) return `${bytes < 1e8 ? nf.format(bytes / 1e6) : Math.round(bytes / 1e6)} ${units[1]}`
  return `${Math.max(1, Math.round(bytes / 1e3))} ${units[0]}`
}

// Opens the Stripe payment page of an order (extra days, retouching, tip).
// Resolves with the error code when the server refuses it.
export type CheckoutOrder =
  | { kind: 'extend'; days: number }
  | { kind: 'retouch'; items: number[] }
  | { kind: 'tip'; amount: number }

export async function startCheckout(code: string, order: CheckoutOrder, lang: string): Promise<string> {
  const res = await fetch(`/api/t/${code}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...order, lang }),
  })
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
  if (!res.ok || !data.url) throw new Error(data.error ?? String(res.status))
  window.location.assign(data.url)
  return data.url
}
