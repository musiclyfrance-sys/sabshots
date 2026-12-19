'use client'

import { useEffect, useSyncExternalStore, type ComponentProps } from 'react'
import { usePathname } from 'next/navigation'
import { bookingUrl, detectAiSource, type AiSource } from '@/lib/booking'

// The assistant that sent the visitor (if any) is read once, when they land, and
// kept in memory for the rest of the visit: moving between pages of the site does
// not reload it. Nothing is written on the visitor's device, so no cookie banner.
let landing: AiSource | null | undefined
function landingSource(): AiSource | null {
  if (landing === undefined) landing = detectAiSource(document.referrer, window.location.search)
  return landing
}
const subscribe = () => () => {}
const noSource = () => null

// WhatsApp link for the page being viewed. The server render and the first
// browser render use the same link; the assistant's name is added just after.
export function useBookingUrl(): string {
  const pathname = usePathname()
  const source = useSyncExternalStore(subscribe, landingSource, noSource)
  return bookingUrl(pathname, source)
}

// Counts a visit sent by an AI assistant, once per arrival: only the assistant's
// name and the landing page are sent to the site's own counter (src/lib/ai-visits.ts).
let reported = false
export function useAiVisitReport(): void {
  const pathname = usePathname()
  useEffect(() => {
    if (reported) return
    reported = true
    const source = landingSource()
    if (!source || !pathname) return
    try {
      navigator.sendBeacon('/api/ai-visit', JSON.stringify({ source, path: pathname }))
    } catch {
      // Counting is best effort and never gets in the visitor's way.
    }
  }, [pathname])
}

// "Book a Session" link for server-rendered pages (client components can call
// useBookingUrl directly).
export default function BookingLink(props: Omit<ComponentProps<'a'>, 'href' | 'target' | 'rel'>) {
  return <a {...props} href={useBookingUrl()} target="_blank" rel="noopener noreferrer" />
}
