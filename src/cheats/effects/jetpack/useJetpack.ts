import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useMediaQuery } from '../../../components/utils/useMediaQuery'
import { cheatsWorkAt } from '../../cheat-paths'
import { useCheatState } from '../../cheat-store'
import { Point, trackMouse } from '../../track-mouse'
import { launchJetpack } from './launch-jetpack'

/** ROCKETMAN: a jetpack on the cursor, until the code is typed again. */
export function useJetpack() {
  const { jetpackOn } = useCheatState()
  const { pathname } = useLocation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const flying = jetpackOn && cheatsWorkAt(pathname)

  const mouse = useRef<Point | null>(null)

  // Tracked before the code is typed, so the jetpack can start where the mouse is.
  useEffect(() => trackMouse(mouse), [])

  useEffect(() => {
    if (!flying) return
    const jetpack = launchJetpack(still, mouse.current)
    return () => jetpack.land()
  }, [flying, still])
}
