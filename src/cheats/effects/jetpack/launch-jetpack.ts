import { Point } from '../../track-mouse'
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
  BOARDING_SECONDS,
  createBody,
  CRUISE_HANDLING,
  CURSOR_HANDLING,
  setBoardingHandling,
  stepFall,
  stepFlight,
} from './jetpack-physics'
import styles from './jetpack.module.scss'

/** Caps a frame's step, so coming back to a paused tab doesn't fling it. */
const MAX_FRAME_STEP = 0.05
/** Close enough to the mouse to take over from the arrow. */
const BOARDING_PX = 12
const BOB_PX = 6
const BOB_RATE = 2.4
const FADE_SECONDS = 0.5

export type Jetpack = {
  /** Gives the cursor back and drops the jetpack off the page. */
  land: () => void
}

/**
 * Flies a jetpack in from below to the cursor at `mouse`, and takes the arrow's place once it gets there.
 * With no mouse to fly to, it waits in the middle of the screen for one. On a touch screen it flies to
 * each tap or drag. With `still` set (reduced motion) it sits exactly on the pointer, with no flight, lag,
 * trail or fall.
 */
export function launchJetpack(still: boolean, mouse: Point | null): Jetpack {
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
    // Its own size, not the window's: a phone's keyboard can change one without the other.
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()

  let targetX = mouse?.x ?? width / 2
  // The visible part of the page, which a phone's keyboard cuts short.
  let targetY = mouse?.y ?? (window.visualViewport?.height ?? height) * 0.6
  const body = createBody(targetX, still ? targetY : height + PACK_HEIGHT)
  let hasMouse = mouse !== null
  // Whether it has reached the mouse and stands in for the arrow, which stays on show until then.
  let aboard = false
  let boardingFor = 0
  const boarding = { ...CRUISE_HANDLING }
  const setAboard = (next: boolean) => {
    aboard = next
    boardingFor = 0
    root.classList.toggle(styles.flying, next)
  }
  if (still) setAboard(hasMouse)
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

  const followTo = (x: number, y: number, isTouch: boolean, isPress: boolean) => {
    hasMouse = !isTouch
    if (still) setAboard(hasMouse)
    else if (!hasMouse) setAboard(false)
    targetX = x
    targetY = y
    // A click lands where the mouse is, so the arrow has to be there too.
    if (still || (aboard && isPress)) sitOnTarget()
    if (still) paint(0)
  }
  const follow = (event: PointerEvent) =>
    followTo(
      event.clientX,
      event.clientY,
      event.pointerType === 'touch',
      event.type === 'pointerdown'
    )
  // Pointer events stop once a drag starts scrolling the page. Touch events carry on until the finger lifts.
  const followFinger = ({ touches: [finger] }: TouchEvent) => {
    if (finger) followTo(finger.clientX, finger.clientY, true, false)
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
      if (hasMouse && !aboard) {
        boardingFor += dt
        setBoardingHandling(boarding, boardingFor)
      }
      const handling = aboard ? CURSOR_HANDLING : hasMouse ? boarding : CRUISE_HANDLING
      stepFlight(body, targetX, targetY + bob, handling, dt)
      if (hasMouse && !aboard) {
        const away = Math.hypot(targetX - body.x, targetY - body.y)
        if (away < BOARDING_PX || boardingFor >= BOARDING_SECONDS) setAboard(true)
      }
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
  window.addEventListener('touchmove', followFinger, { passive: true })
  if (still) paint(0)
  else frameId = requestAnimationFrame(frame)

  return {
    land() {
      if (landing) return
      landing = true
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerdown', follow)
      window.removeEventListener('touchmove', followFinger)
      root.classList.remove(styles.flying)
      if (still) remove()
    },
  }
}
