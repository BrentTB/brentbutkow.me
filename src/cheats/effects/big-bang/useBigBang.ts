import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useMediaQuery } from '../../../components/utils/useMediaQuery'
import { useCheatState } from '../../cheat-store'
import { detonate } from './detonate'

/** BIGBANG: blows up the page on screen, once each time the code is typed. */
export function useBigBang() {
  const { bigBangs } = useCheatState()
  const { pathname } = useLocation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const seen = useRef(bigBangs)
  const cleanUp = useRef<() => void>(undefined)

  useEffect(() => {
    if (bigBangs === seen.current) return
    seen.current = bigBangs
    cleanUp.current?.()
    const page = document.querySelector('main')
    cleanUp.current = page ? detonate(page, still) : undefined
  }, [bigBangs, still])

  // The debris belongs to the page it came from.
  useEffect(() => () => cleanUp.current?.(), [pathname])
}
