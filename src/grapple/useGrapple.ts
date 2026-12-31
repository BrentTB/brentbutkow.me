import { RefObject, useEffect } from 'react'
import { everyFrame } from '../utils/every-frame'
import { drawGrapple, readPalette } from './draw-grapple'
import { BALL_RADIUS, createSwing, fireHook, hangStill, letGo, stepSwing } from './swing'

/** How long a finger rests before it hooks the ball. A quicker swipe scrolls the page as usual. */
export const TOUCH_HOLD_MS = 180
const TOUCH_SLACK_PX = 10
/** A press longer than this, or that moved further, was a swing and not a click on what is underneath. */
export const CLICK_MS = 250
const CLICK_SLACK_PX = 8

/** Marks the grapple's own controls, which a press has to reach. */
export const GRAPPLE_CONTROLS = 'data-grapple-controls'

/** Things a press already means something to. */
const KEEPS_PRESS = `[${GRAPPLE_CONTROLS}], input, textarea, select, [contenteditable], [role="slider"], [aria-modal="true"]`

const room = () => ({ width: window.innerWidth, height: window.innerHeight })

/** Hold to hook the ball to the pointer, move to swing it, and let go to throw it. */
export function useGrapple(
  canvasRef: RefObject<HTMLCanvasElement>,
  /** Reduced motion: the ball only hangs from the pointer, and stays where it is left. */
  still: boolean,
  onPutAway: () => void
) {
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const palette = readPalette()
    let size = room()
    const swing = createSwing(size)
    if (still) swing.ball.y = size.height - BALL_RADIUS
    const pointer = { x: 0, y: 0 }

    let press: { id: number; x: number; y: number; at: number } | null = null
    let caught = false
    let wasSwing = false
    let holdTimer: ReturnType<typeof setTimeout> | undefined

    const draw = () => drawGrapple(ctx, swing, palette)
    const fit = () => {
      size = room()
      const scale = window.devicePixelRatio || 1
      canvas.width = Math.round(size.width * scale)
      canvas.height = Math.round(size.height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      draw()
    }
    fit()

    const rootStyle = document.documentElement.style
    const holdText = (hold: boolean) => {
      const value = hold ? 'none' : ''
      rootStyle.setProperty('user-select', value)
      rootStyle.setProperty('-webkit-user-select', value)
      rootStyle.setProperty('-webkit-touch-callout', value)
    }

    const hang = () => {
      hangStill(swing, pointer, size)
      draw()
    }
    const grab = () => {
      caught = true
      if (still) hang()
      else fireHook(swing)
    }
    const release = () => {
      clearTimeout(holdTimer)
      holdText(false)
      press = null
      if (!caught) return
      caught = false
      letGo(swing)
      if (still) draw()
    }

    const onDown = (event: PointerEvent) => {
      wasSwing = false
      if (press || event.button !== 0) return
      if (event.target instanceof Element && event.target.closest(KEEPS_PRESS)) return
      const { pointerId: id, clientX: x, clientY: y } = event
      press = { id, x, y, at: performance.now() }
      pointer.x = x
      pointer.y = y
      holdText(true)
      if (event.pointerType === 'touch') holdTimer = setTimeout(grab, TOUCH_HOLD_MS)
      else grab()
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== press?.id) return
      pointer.x = event.clientX
      pointer.y = event.clientY
      const moved = Math.hypot(pointer.x - press.x, pointer.y - press.y)
      if (!caught) {
        if (moved > TOUCH_SLACK_PX) release()
        return
      }
      if (moved > CLICK_SLACK_PX) wasSwing = true
      if (still) hang()
    }
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== press?.id) return
      if (caught && performance.now() - press.at > CLICK_MS) wasSwing = true
      release()
    }
    // A click with no detail comes from the keyboard, so it can't be the end of a swing.
    const onClick = (event: MouseEvent) => {
      if (!wasSwing || event.detail === 0) return
      wasSwing = false
      event.preventDefault()
      event.stopPropagation()
    }
    // While the ball is held, a drag swings it: the page doesn't scroll and links aren't picked up.
    const holdPage = (event: Event) => {
      if (caught) event.preventDefault()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) onPutAway()
    }

    const stop = still
      ? () => {}
      : everyFrame((dt) => {
          stepSwing(swing, pointer, size, dt)
          draw()
        })
    window.addEventListener('resize', fit)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('blur', release)
    window.addEventListener('click', onClick, true)
    window.addEventListener('touchmove', holdPage, { passive: false })
    window.addEventListener('dragstart', holdPage)
    window.addEventListener('contextmenu', holdPage)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      stop()
      release()
      window.removeEventListener('resize', fit)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('blur', release)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('touchmove', holdPage)
      window.removeEventListener('dragstart', holdPage)
      window.removeEventListener('contextmenu', holdPage)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [canvasRef, still, onPutAway])
}
