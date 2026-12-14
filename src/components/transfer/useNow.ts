'use client'

// One clock for the whole page, ticking every second while something listens.
// The server time is used for the first render, so the countdown never jumps
// between the HTML and the page coming to life.
import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()
let now = typeof window === 'undefined' ? 0 : Date.now()
let timer: ReturnType<typeof setTimeout> | undefined

function tick() {
  now = Date.now()
  listeners.forEach((l) => l())
  // Aligned on the second, so every digit changes at the same moment.
  timer = setTimeout(tick, 1000 - (now % 1000) + 5)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!timer) {
    now = Date.now()
    timer = setTimeout(tick, 1000 - (now % 1000) + 5)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer) {
      clearTimeout(timer)
      timer = undefined
    }
  }
}

export function useNow(serverNow: number): number {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => serverNow
  )
}
