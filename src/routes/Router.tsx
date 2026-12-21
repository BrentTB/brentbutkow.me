import { Route, Routes, useLocation } from 'react-router-dom'
import { Suspense, useEffect } from 'react'
import { routes } from './routes.config'
import { useRouteMeta } from './useRouteMeta'
import { recordVisit } from './navigation-history'
import { recordPageVisit } from '../achievements/visitor-achievements'
import { routePaths } from './routes.paths'
import { useAnimatedFavicon } from '../favicon/useAnimatedFavicon'

// The pages a visitor must see for the "every page" trophy: home plus every navbar tab.
const TOUR_PATHS = [
  routePaths.home,
  ...routes.filter((route) => !route.dontShowInNavbar).map((route) => route.path),
]

export function Router() {
  const { pathname } = useLocation()
  useRouteMeta()
  useAnimatedFavicon()
  useEffect(() => {
    window.scrollTo(0, 0)
    recordVisit(pathname)
    recordPageVisit(pathname, TOUR_PATHS)
  }, [pathname])

  return (
    <Suspense fallback={null}>
      <Routes>
        {routes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Routes>
    </Suspense>
  )
}
