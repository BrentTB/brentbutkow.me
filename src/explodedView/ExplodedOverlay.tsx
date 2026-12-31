import { lazy, Suspense, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { rebuildPage, usePageExploded } from './exploded-store'

const ExplodedView = lazy(() =>
  import('./ExplodedView').then((module) => ({ default: module.ExplodedView }))
)

/** The exploded view of whichever page is open. */
export function ExplodedOverlay() {
  const exploded = usePageExploded()
  const { pathname } = useLocation()

  // It is a copy of one page, so it can't outlive it.
  useEffect(() => rebuildPage, [pathname])

  return exploded ? (
    <Suspense fallback={null}>
      <ExplodedView />
    </Suspense>
  ) : null
}
