import { lazy, Suspense, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { closeMaze, useMazeOpen } from './maze-store'

const Maze = lazy(() => import('./Maze').then((module) => ({ default: module.Maze })))

/** The maze, over whichever page it was opened from. */
export function MazeOverlay() {
  const open = useMazeOpen()
  const { pathname } = useLocation()

  // Going back or forward leaves it, as a door does.
  useEffect(() => closeMaze, [pathname])

  return open ? (
    <Suspense fallback={null}>
      <Maze />
    </Suspense>
  ) : null
}
