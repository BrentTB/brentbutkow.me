import { Route, Routes, useLocation } from 'react-router-dom'
import { Suspense, useEffect } from 'react'
import { routes } from './routes.config'
import { useRouteMeta } from './useRouteMeta'
import { recordVisit } from './navigation-history'
import {
  VisitorAchievement,
  isNightOwlHour,
  recordPageVisit,
  unlock,
} from '../achievements/visitor-achievements'
import { browsableRoutePaths } from './routes.meta'
import { recordPageThisVisit } from '../tillSlip/visit'
import { useAnimatedFavicon } from '../favicon/useAnimatedFavicon'

export function Router() {
  const { pathname } = useLocation()
  useRouteMeta()
  useAnimatedFavicon()
  useEffect(() => {
    if (isNightOwlHour(new Date().getHours())) unlock(VisitorAchievement.nightOwl)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    recordVisit(pathname)
    recordPageVisit(pathname, browsableRoutePaths)
    recordPageThisVisit(pathname)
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
