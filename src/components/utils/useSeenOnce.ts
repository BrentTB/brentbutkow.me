import { RefObject, useEffect, useState } from 'react'

/**
 * True once the element has scrolled at least `threshold` into view, and true from then on. While
 * `enabled` is false it reports false and observes nothing. Without `IntersectionObserver` it reports
 * true straight away, so nothing waits on an event that can never come.
 */
export function useSeenOnce(
  ref: RefObject<Element | null>,
  enabled: boolean,
  threshold = 0.5
): boolean {
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (!enabled || seen) return
    const element = ref.current
    if (element === null) return
    if (typeof IntersectionObserver !== 'function') {
      setSeen(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { threshold }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, enabled, seen, threshold])

  return enabled && seen
}
