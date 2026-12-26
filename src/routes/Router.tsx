import { Route, Routes, useLocation } from 'react-router-dom'
import { Suspense, useEffect } from 'react'
import { routes } from './routes.config'
import { useRouteMeta } from './useRouteMeta'
import { scrollToHashOrTop } from '../components/utils/anchor-scroll'
import { recordVisit } from './navigation-history'
import {
  VisitorAchievement,
  isNightOwlHour,
  recordPageVisit,
  unlock,
} from '../achievements/visitor-achievements'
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
    if (isNightOwlHour(new Date().getHours())) unlock(VisitorAchievement.nightOwl)
  }, [])
  useEffect(() => {
    scrollToHashOrTop()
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
