export type Body = {
  x: number
  y: number
  vx: number
  vy: number
  /** Radians, positive leaning right. */
  tilt: number
  /** How hard the engine is burning, 0 to 1. */
  thrust: number
}

/** A spring towards the target: `pull` per px of distance, `drag` per px/s of speed. */
export type Handling = { pull: number; drag: number }

/** Quick enough to aim with: about a tenth of a second behind the mouse, with a little overshoot. */
export const CURSOR_HANDLING: Handling = { pull: 420, drag: 29 }
/** A flight you can watch, for going to a tap or to the middle of the screen. */
export const CRUISE_HANDLING: Handling = { pull: 22, drag: 6.5 }

/** How long the flight to the mouse takes to tighten up, so it always catches one that keeps moving. */
export const BOARDING_SECONDS = 1.4

/** Sets `handling` for a flight to the mouse: a cruise at first, as quick as the cursor by the end. */
export function setBoardingHandling(handling: Handling, seconds: number) {
  const progress = Math.min(seconds / BOARDING_SECONDS, 1) ** 2
  handling.pull = CRUISE_HANDLING.pull + (CURSOR_HANDLING.pull - CRUISE_HANDLING.pull) * progress
  handling.drag = CRUISE_HANDLING.drag + (CURSOR_HANDLING.drag - CRUISE_HANDLING.drag) * progress
}

const GRAVITY = 1500
const FULL_THRUST = 9000
export const HOVER_THRUST = 0.25
const TILT_PER_SPEED = 0.0007
export const MAX_TILT = 0.55
const TILT_RESPONSE = 14
const FALL_SPIN = 1.6
const BOUNCE = 0.35
const FLOOR_GRIP = 0.6
/** Slower than this off the floor and it stays down. */
const REST_SPEED = 90
/** The stiffest spring stays stable at this step, so a slow frame is split into several. */
const MAX_STEP = 1 / 120

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const createBody = (x: number, y: number): Body => ({
  x,
  y,
  vx: 0,
  vy: 0,
  tilt: 0,
  thrust: HOVER_THRUST,
})

/** Flies the body towards the target for `dt` seconds. */
export function stepFlight(
  body: Body,
  targetX: number,
  targetY: number,
  { pull, drag }: Handling,
  dt: number
) {
  const steps = Math.max(1, Math.ceil(dt / MAX_STEP))
  const step = dt / steps
  for (let i = 0; i < steps; i++) {
    const ax = pull * (targetX - body.x) - drag * body.vx
    const ay = pull * (targetY - body.y) - drag * body.vy
    body.vx += ax * step
    body.vy += ay * step
    body.x += body.vx * step
    body.y += body.vy * step
    const push = clamp(Math.hypot(ax, ay) / FULL_THRUST, HOVER_THRUST, 1)
    body.thrust += (push - body.thrust) * Math.min(1, TILT_RESPONSE * step)
    const lean = clamp(body.vx * TILT_PER_SPEED, -MAX_TILT, MAX_TILT)
    body.tilt += (lean - body.tilt) * Math.min(1, TILT_RESPONSE * step)
  }
}

/** Drops the body with the engine off. Returns true once it has come to rest on the floor. */
export function stepFall(body: Body, floor: number, dt: number): boolean {
  body.thrust = 0
  body.vy += GRAVITY * dt
  body.x += body.vx * dt
  body.y += body.vy * dt
  if (body.y < floor) {
    body.tilt += FALL_SPIN * dt
    return false
  }
  body.y = floor
  body.vx *= FLOOR_GRIP
  body.vy *= -BOUNCE
  if (Math.abs(body.vy) > REST_SPEED) return false
  body.vx = 0
  body.vy = 0
  return true
}
