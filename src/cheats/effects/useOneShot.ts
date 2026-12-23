import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useMediaQuery } from '../../components/utils/useMediaQuery'

/** Starts an effect on the page and returns a function that ends it early. */
type Play = (page: Element, still: boolean) => () => void

/**
 * Plays an effect on the page each time `count` goes up, starting over if the last one is still going.
 * A count that drops back only ends it.
 * `still` is set under reduced motion.
 */
export function useOneShot(count: number, play: Play) {
  const { pathname } = useLocation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const seen = useRef(count)
  const cleanUp = useRef<() => void>(undefined)

  useEffect(() => {
    if (count === seen.current) return
    const isNew = count > seen.current
    seen.current = count
    cleanUp.current?.()
    const page = isNew ? document.querySelector('main') : null
    cleanUp.current = page ? play(page, still) : undefined
  }, [count, play, still])

  // Whatever is on the page belongs to the page it came from.
  useEffect(() => () => cleanUp.current?.(), [pathname])
}
