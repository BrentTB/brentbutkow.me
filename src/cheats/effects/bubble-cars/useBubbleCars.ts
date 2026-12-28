import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useMediaQuery } from '../../../components/utils/useMediaQuery'
import { cheatsWorkAt } from '../../cheat-paths'
import { useCheatState } from '../../cheat-store'
import { bubbleFor, dragEatsClick, floatAway } from './float-away'

/** BUBBLECARS: whatever is clicked floats up and drops back, until the code is typed again. */
export function useBubbleCars() {
  const { bubblesOn } = useCheatState()
  const { pathname } = useLocation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const floating = bubblesOn && cheatsWorkAt(pathname)

  useEffect(() => {
    if (!floating) return
    const onClick = (event: MouseEvent) => {
      const element = bubbleFor(event.target)
      if (element) floatAway(element, still)
    }
    // Capture hears clicks that a widget stops. The click itself is left alone.
    document.addEventListener('click', onClick, true)
    // Pressing on selected text and moving a pixel or two drags the text, and the browser drops the click.
    const onDragStart = (event: DragEvent) => {
      if (dragEatsClick(event.target)) event.preventDefault()
    }
    document.addEventListener('dragstart', onDragStart)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('dragstart', onDragStart)
    }
  }, [floating, still])
}
