import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { rebuildPage, usePageExploded } from './exploded-store'

const ExplodedView = lazy(() =>
  import('./ExplodedView').then((module) => ({ default: module.ExplodedView }))
)

/** The longest the page is given to settle. */
const MAX_SETTLE_MS = 700

/**
 * Resolves once nothing on the page is still on its way in, like the line a command adds to the terminal.
 * Animations that never end don't count.
 */
function pageSettled(): Promise<unknown> {
  const arriving = (document.getAnimations?.() ?? []).filter(
    ({ effect }) => effect?.getComputedTiming().endTime !== Infinity
  )
  return Promise.race([
    Promise.allSettled(arriving.map(({ finished }) => finished)),
    new Promise((resolve) => setTimeout(resolve, MAX_SETTLE_MS)),
  ])
}

/** The exploded view of whichever page is open. */
export function ExplodedOverlay() {
  const exploded = usePageExploded()
  const { pathname } = useLocation()

  // It is a copy of one page, so it can't outlive it.
  useEffect(() => rebuildPage, [pathname])

  // The view shows a copy, so the page has to be as it will be when the view closes.
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!exploded) return
    let cancelled = false
    void pageSettled().then(() => {
      if (!cancelled) setSettled(true)
    })
    return () => {
      cancelled = true
      setSettled(false)
    }
  }, [exploded])

  return exploded && settled ? (
    <Suspense fallback={null}>
      <ExplodedView />
    </Suspense>
  ) : null
}
