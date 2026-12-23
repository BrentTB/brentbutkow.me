import {
  drawExhaust,
  drawJetpack,
  nozzleX,
  nozzleY,
  PACK_HEIGHT,
  readPalette,
} from './draw-jetpack'
import { burn, createExhaust, stepExhaust } from './exhaust'
import {
  createBody,
  CRUISE_HANDLING,
  CURSOR_HANDLING,
  stepFall,
  stepFlight,
} from './jetpack-physics'
import styles from './jetpack.module.scss'

/** Caps a frame's step, so coming back to a paused tab doesn't fling it. */
const MAX_FRAME_STEP = 0.05
/** How far above a fingertip it hovers, where the finger isn't covering it. */
export const FINGER_CLEARANCE = 80
const BOB_PX = 6
const BOB_RATE = 2.4
const FADE_SECONDS = 0.5

export type Jetpack = {
  /** Gives the cursor back and drops the jetpack off the page. */
  land: () => void
}

/**
 * Puts a jetpack on the cursor. It flies in from below to the middle of the screen, then follows the
 * mouse. On a touch screen it flies to each tap or drag. With `still` set (reduced motion) it sits
 * exactly on the pointer, with no lag, trail or fall.
 */
export function launchJetpack(still: boolean): Jetpack {
  const canvas = document.createElement('canvas')
  canvas.className = styles.canvas
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  if (!ctx) return { land: () => {} }
  document.body.appendChild(canvas)

  const root = document.documentElement
  const palette = readPalette()
  const exhaust = createExhaust()
  let width = 0
  let height = 0
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()

  let targetX = width / 2
  // The visible part of the page, which a phone's keyboard cuts short.
  let targetY = (window.visualViewport?.height ?? height) * 0.6
  const body = createBody(targetX, still ? targetY : height + PACK_HEIGHT)
  let hasMouse = false
  let landing = false
  let restedFor = 0

  const paint = (flicker: number) => {
    ctx.clearRect(0, 0, width, height)
    drawExhaust(ctx, exhaust, palette)
    ctx.globalAlpha = Math.max(0, 1 - restedFor / FADE_SECONDS)
    drawJetpack(ctx, body, palette, flicker, !landing)
    ctx.globalAlpha = 1
  }

  const sitOnTarget = () => {
    body.x = targetX
    body.y = targetY
    body.vx = 0
    body.vy = 0
  }

  const follow = (event: PointerEvent) => {
    hasMouse = event.pointerType !== 'touch'
    root.classList.toggle(styles.flying, hasMouse)
    targetX = event.clientX
    targetY = hasMouse ? event.clientY : Math.max(0, event.clientY - FINGER_CLEARANCE)
    // A click lands where the mouse is, so the arrow has to be there too.
    if (still || (hasMouse && event.type === 'pointerdown')) sitOnTarget()
    if (still) paint(0)
  }
  const resizeStill = () => {
    resize()
    if (still) paint(0)
  }

  let frameId = 0
  let lastMs = 0
  let seconds = 0
  const remove = () => {
    cancelAnimationFrame(frameId)
    window.removeEventListener('resize', resizeStill)
    canvas.remove()
  }
  const frame = (nowMs: number) => {
    const dt = lastMs === 0 ? 0 : Math.min((nowMs - lastMs) / 1000, MAX_FRAME_STEP)
    lastMs = nowMs
    seconds += dt
    if (landing) {
      if (restedFor > 0 || stepFall(body, height - PACK_HEIGHT, dt)) restedFor += dt
      if (restedFor >= FADE_SECONDS) {
        remove()
        return
      }
    } else {
      const bob = hasMouse ? 0 : Math.sin(seconds * BOB_RATE) * BOB_PX
      const fromX = nozzleX(body)
      const fromY = nozzleY(body)
      stepFlight(body, targetX, targetY + bob, hasMouse ? CURSOR_HANDLING : CRUISE_HANDLING, dt)
      burn(
        exhaust,
        fromX,
        fromY,
        nozzleX(body),
        nozzleY(body),
        body.tilt,
        body.thrust,
        dt,
        Math.random
      )
    }
    stepExhaust(exhaust, dt)
    paint(Math.random())
    frameId = requestAnimationFrame(frame)
  }

  window.addEventListener('resize', resizeStill)
  window.addEventListener('pointermove', follow)
  window.addEventListener('pointerdown', follow)
  if (still) paint(0)
  else frameId = requestAnimationFrame(frame)

  return {
    land() {
      if (landing) return
      landing = true
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerdown', follow)
      root.classList.remove(styles.flying)
      if (still) remove()
    },
  }
}
