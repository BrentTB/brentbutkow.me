import { RefObject, useEffect, useState } from 'react'
import { OPENING_POSE, Pose, poseForKey, spreadBy, turnBy } from './pose'

const SPREAD_PER_WHEEL_PX = 0.002
const SPREAD_PER_PINCH_PX = 0.006

type Point = { x: number; y: number }

/** Drag to turn, scroll or pinch to spread, and the arrow, plus and minus keys for the same. */
export function usePoseControls(stageRef: RefObject<HTMLElement>) {
  const [pose, setPose] = useState<Pose>(OPENING_POSE)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const fingers = new Map<number, Point>()
    const pinchWidth = () => {
      const [a, b] = [...fingers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const onDown = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('button')) return
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      stage.setPointerCapture?.(event.pointerId)
      setDragging(true)
    }
    const onMove = (event: PointerEvent) => {
      const from = fingers.get(event.pointerId)
      if (!from) return
      const before = fingers.size === 2 ? pinchWidth() : 0
      const to = { x: event.clientX, y: event.clientY }
      fingers.set(event.pointerId, to)
      if (fingers.size === 1) setPose((current) => turnBy(current, to.x - from.x, to.y - from.y))
      else if (fingers.size === 2) {
        const wider = pinchWidth() - before
        setPose((current) => spreadBy(current, wider * SPREAD_PER_PINCH_PX))
      }
    }
    const onUp = (event: PointerEvent) => {
      fingers.delete(event.pointerId)
      if (fingers.size === 0) setDragging(false)
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      setPose((current) => spreadBy(current, -event.deltaY * SPREAD_PER_WHEEL_PX))
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (!poseForKey(OPENING_POSE, event.key)) return
      event.preventDefault()
      setPose((current) => poseForKey(current, event.key) ?? current)
    }
    stage.addEventListener('pointerdown', onDown)
    stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerup', onUp)
    stage.addEventListener('pointercancel', onUp)
    stage.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    return () => {
      stage.removeEventListener('pointerdown', onDown)
      stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerup', onUp)
      stage.removeEventListener('pointercancel', onUp)
      stage.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [stageRef])

  return { pose, dragging }
}
