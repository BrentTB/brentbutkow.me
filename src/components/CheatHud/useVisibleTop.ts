import { useEffect } from 'react'

export const VISIBLE_TOP_VAR = '--visible-top'

/**
 * Keeps `--visible-top` on the root element: how far down the layout viewport the visible part of the
 * screen starts, in px. A phone's keyboard slides the page up to show the focused field, and takes fixed
 * elements off the top with it. Adding this to their `top` keeps them on screen.
 */
export function useVisibleTop() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const { style } = document.documentElement
    const update = () => style.setProperty(VISIBLE_TOP_VAR, `${Math.max(0, viewport.offsetTop)}px`)
    update()
    viewport.addEventListener('scroll', update)
    viewport.addEventListener('resize', update)
    return () => {
      viewport.removeEventListener('scroll', update)
      viewport.removeEventListener('resize', update)
      style.removeProperty(VISIBLE_TOP_VAR)
    }
  }, [])
}
