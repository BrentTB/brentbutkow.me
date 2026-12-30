import { useEffect } from 'react'

/** Pixels the mouse can drift, from a bumped desk say, before it counts as someone coming back. */
export const MOUSE_SLACK_PX = 12

/**
 * Calls `onDismiss` on any key, click, scroll or real mouse movement. The input that does it goes no
 * further, so waking the page never presses something on it.
 */
export function useDismissOnInput(onDismiss: () => void) {
  useEffect(() => {
    let origin: { x: number; y: number } | null = null

    const onPointerMove = ({ clientX: x, clientY: y }: PointerEvent) => {
      origin ??= { x, y }
      if (Math.hypot(x - origin.x, y - origin.y) > MOUSE_SLACK_PX) onDismiss()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      // Still holding the key that started it.
      if (event.repeat) return
      event.stopImmediatePropagation()
      // Browser shortcuts such as reload keep working.
      if (!event.metaKey && !event.ctrlKey && !event.altKey) event.preventDefault()
      onDismiss()
    }
    const onClick = (event: MouseEvent) => {
      event.stopImmediatePropagation()
      event.preventDefault()
      onDismiss()
    }

    window.addEventListener('pointermove', onPointerMove, true)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('click', onClick, true)
    window.addEventListener('wheel', onDismiss, { capture: true, passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointerMove, true)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('wheel', onDismiss, true)
    }
  }, [onDismiss])
}
