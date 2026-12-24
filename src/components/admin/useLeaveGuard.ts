'use client'

import { useEffect, useEffectEvent } from 'react'

const QUESTION = 'Tes changements ne sont pas enregistrés. Quitter cette page quand même ?'

// While `active`, asks before leaving a page that has unsaved changes: closing or
// reloading the tab, any link that would replace the page, any button marked
// data-leave (sign out), and the browser's Back and Forward buttons. No page can hold
// back a second Back made right after the first one was refused: `onForced` is then
// called, so the page can put its changes aside.
export function useLeaveGuard(active: boolean, onForced?: () => void) {
  const forced = useEffectEvent(() => onForced?.())
  useEffect(() => {
    if (!active) return
    // Once the answer is yes, the browser must not ask again if Next.js reloads the page.
    let accepted = 0
    const ask = () => {
      const yes = confirm(QUESTION)
      if (yes) accepted = Date.now()
      return yes
    }
    const onUnload = (e: BeforeUnloadEvent) => { if (Date.now() - accepted > 10_000) e.preventDefault() }
    // Listening on the window, in the capture phase, runs before Next.js does.
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a, [data-leave]') : null
      // A link inside a text being edited only takes the cursor.
      if (!link || link.isContentEditable || link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return
      if (ask()) return
      e.preventDefault()
      e.stopPropagation()
    }
    // Back and Forward stay inside the app, so they never unload the page. Only the
    // Navigation API can hold them back; a browser without it (Safari before 26.2)
    // leaves without asking.
    const { navigation } = window as Window & { navigation?: EventTarget }
    const onNavigate = (e: Event & { navigationType?: string; destination?: { sameDocument: boolean } }) => {
      if (e.navigationType !== 'traverse') return
      if (!e.cancelable) {
        if (e.destination?.sameDocument) forced()
      } else if (!ask()) e.preventDefault()
    }
    const onPopState = () => { if (!navigation) forced() }
    window.addEventListener('beforeunload', onUnload)
    window.addEventListener('click', onClick, true)
    window.addEventListener('popstate', onPopState, true)
    navigation?.addEventListener('navigate', onNavigate)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', onPopState, true)
      navigation?.removeEventListener('navigate', onNavigate)
    }
  }, [active])
}
