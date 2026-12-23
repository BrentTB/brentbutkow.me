import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useMediaQuery } from '../../../components/utils/useMediaQuery'
import { cheatsWorkAt } from '../../cheat-paths'
import { useCheatState } from '../../cheat-store'
import { launchJetpack } from './launch-jetpack'

/** ROCKETMAN: a jetpack on the cursor, until the code is typed again. */
export function useJetpack() {
  const { jetpackOn } = useCheatState()
  const { pathname } = useLocation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const flying = jetpackOn && cheatsWorkAt(pathname)

  useEffect(() => {
    if (!flying) return
    const jetpack = launchJetpack(still)
    return () => jetpack.land()
  }, [flying, still])
}
