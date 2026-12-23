import { useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '../components/utils/useMediaQuery'

export const COUNT_UP_MS = 1400

/** Rolls from the number on screen (`initial` at first) up to `target`. Jumps straight there under reduced motion. */
export function useCountUp(target: number, initial = 0): number {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [shown, setShown] = useState(initial)
  const shownRef = useRef(initial)

  useEffect(() => {
    const from = shownRef.current
    if (from === target) return
    const show = (value: number) => {
      shownRef.current = value
      setShown(value)
    }
    if (reducedMotion) {
      show(target)
      return
    }
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(Math.max((now - start) / COUNT_UP_MS, 0), 1)
      show(Math.round(from + (target - from) * progress))
      if (progress < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, reducedMotion])

  return shown
}
