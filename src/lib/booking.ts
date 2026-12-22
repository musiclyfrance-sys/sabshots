// WhatsApp booking link: the single source of truth for every "Book a Session"
// button. WhatsApp opens with a first message already written. That message names
// the page the visitor was on, and the AI assistant that sent them when the browser
// says so, which tells Yassir where each request comes from without any cookie.

const WHATSAPP_NUMBER = '33652656404'

export type AiSource = 'ChatGPT' | 'Perplexity' | 'Gemini' | 'Copilot' | 'Claude'

// How each assistant shows up: the site the visitor came from (referrer), or the
// utm_source it adds to the links it gives.
const AI_SOURCES: { name: AiSource; hosts: string[]; utm: string[] }[] = [
  { name: 'ChatGPT', hosts: ['chatgpt.com', 'chat.openai.com'], utm: ['chatgpt.com', 'chatgpt', 'openai'] },
  { name: 'Perplexity', hosts: ['perplexity.ai'], utm: ['perplexity.ai', 'perplexity'] },
  { name: 'Gemini', hosts: ['gemini.google.com'], utm: ['gemini.google.com', 'gemini'] },
  { name: 'Copilot', hosts: ['copilot.microsoft.com', 'copilot.com'], utm: ['copilot.microsoft.com', 'copilot.com', 'copilot'] },
  { name: 'Claude', hosts: ['claude.ai'], utm: ['claude.ai', 'claude'] },
]

export const AI_SOURCE_NAMES: readonly string[] = AI_SOURCES.map((s) => s.name)

// Which AI assistant sent this visitor, or null when nothing says so.
export function detectAiSource(referrer: string, search: string): AiSource | null {
  const utm = (new URLSearchParams(search).get('utm_source') ?? '').trim().toLowerCase()
  let host = ''
  try {
    host = referrer ? new URL(referrer).hostname.toLowerCase() : ''
  } catch {
    host = ''
  }
  for (const source of AI_SOURCES) {
    if (utm && source.utm.includes(utm)) return source.name
    if (host && source.hosts.some((h) => host === h || host.endsWith(`.${h}`))) return source.name
  }
  return null
}

// Names used in the message for the pages that sell a session and for the albums.
// A page missing here still works: its address is turned into words.
const EXPERIENCE_LABELS: Record<string, string> = {
  'eiffel-tower-photographer': 'Eiffel Tower photoshoot',
  'louvre-photoshoot': 'Louvre photoshoot',
  'arc-de-triomphe-photoshoot': 'Arc de Triomphe photoshoot',
  'montmartre-photographer': 'Montmartre photoshoot',
  'sacre-coeur-photoshoot': 'Sacré-Cœur photoshoot',
  'le-marais-photoshoot': 'Le Marais photoshoot',
  'instagram-photographer-paris': 'Instagram photoshoot',
  'couple-photoshoot-paris': 'couple photoshoot',
  'family-photoshoot-paris': 'family photoshoot',
  'surprise-proposal-paris': 'surprise proposal',
  'wedding-photoshoot-paris': 'wedding photoshoot',
  'event-photographer-paris': 'event photography',
}
const ALBUM_LABELS: Record<string, string> = {
  'street-photography': 'street style',
  'eiffel-tower': 'Eiffel Tower',
  'instagrammable-paris': 'Instagrammable Paris',
  couples: 'couples',
  proposals: 'proposals',
  families: 'family',
  weddings: 'wedding',
  nightclubs: 'nightlife',
}

const words = (slug: string) =>
  slug.replace(/[^a-z0-9]+/gi, ' ').trim().slice(0, 80).replace(/\b[a-z]/g, (c) => c.toUpperCase())

// What the visitor was looking at. Only the public sections are named: any other
// address (a private gallery, the admin) gets the general sentence.
function seen(pathname: string): string {
  const [section, slug] = pathname.split('/').filter(Boolean)
  if (slug && section === 'experiences') return `I just saw your ${EXPERIENCE_LABELS[slug] ?? words(slug)} page`
  if (slug && section === 'portfolio') return `I just saw your ${ALBUM_LABELS[slug] ?? words(slug)} album`
  if (slug && section === 'blog') return `I just read your article "${words(slug)}"`
  return 'I just saw your website'
}

export function bookingMessage(pathname: string | null, source: AiSource | null = null): string {
  const found = source ? ` I found you on ${source}.` : ''
  return `Hey,${found} ${seen(pathname ?? '/')} and I want to book a photo session in Paris.`
}

export function bookingUrl(pathname: string | null, source: AiSource | null = null): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(bookingMessage(pathname, source))}`
}
