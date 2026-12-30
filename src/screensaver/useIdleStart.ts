import { useEffect } from 'react'
import { isTypingTarget } from '../components/utils/is-typing-target'

export const IDLE_MS = 90_000

const ACTIVITY_EVENTS = [
  'pointermove',
  'pointerdown',
  'touchstart',
  'keydown',
  'wheel',
  'scroll',
] as const

/** Halfway through something, even if nothing has moved for a while. */
const isBusy = () =>
  document.hidden ||
  isTypingTarget(document.activeElement) ||
  document.querySelector('dialog[open], [aria-modal="true"]') !== null

/** Calls `onIdle` once nothing on the page has been touched for `IDLE_MS`. */
export function useIdleStart(enabled: boolean, onIdle: () => void) {
  useEffect(() => {
    if (!enabled) return
    let lastActive = performance.now()
    let timer: ReturnType<typeof setTimeout>

    const markActive = () => {
      lastActive = performance.now()
    }
    // Activity only moves the timestamp. The timer finds out when it fires, and waits out the rest.
    const check = () => {
      if (isBusy()) markActive()
      const left = lastActive + IDLE_MS - performance.now()
      if (left > 0) timer = setTimeout(check, left)
      else onIdle()
    }
    timer = setTimeout(check, IDLE_MS)

    const options = { capture: true, passive: true }
    ACTIVITY_EVENTS.forEach((type) => window.addEventListener(type, markActive, options))
    document.addEventListener('visibilitychange', markActive)
    return () => {
      clearTimeout(timer)
      ACTIVITY_EVENTS.forEach((type) => window.removeEventListener(type, markActive, options))
      document.removeEventListener('visibilitychange', markActive)
    }
  }, [enabled, onIdle])
}
