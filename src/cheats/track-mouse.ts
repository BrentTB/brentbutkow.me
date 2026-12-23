export type Point = { x: number; y: number }

/**
 * Keeps `mouse.current` on the mouse, or null while it is off the page or hasn't been seen. Touch is
 * ignored. Returns a function that stops tracking.
 */
export function trackMouse(mouse: { current: Point | null }): () => void {
  const root = document.documentElement
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    mouse.current ??= { x: 0, y: 0 }
    mouse.current.x = event.clientX
    mouse.current.y = event.clientY
  }
  const onLeave = () => {
    mouse.current = null
  }
  window.addEventListener('pointermove', onPointer)
  // Finds a mouse that is resting on the page when it loads.
  window.addEventListener('pointerover', onPointer)
  root.addEventListener('pointerleave', onLeave)
  return () => {
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('pointerover', onPointer)
    root.removeEventListener('pointerleave', onLeave)
  }
}
