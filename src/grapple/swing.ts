const GRAVITY = 1500
const HOOK_SPEED = 3200
const REEL_SPEED = 900
const MAX_SPEED = 3200
const BOUNCE = 0.45
/** How much sideways speed is left after each frame spent on the floor, at 60 frames a second. */
const FLOOR_GRIP = 0.96
const SPIN_PER_PX = 0.03
/** How much of the pointer's newest speed is taken up each frame: a mouse moves in jumps. */
const PULL_SMOOTHING = 0.5

export const BALL_RADIUS = 13
/** Rope left between the ball and the pointer once it has been reeled in. */
export const ROPE_PX = 90

export const HookState = { away: 'away', flying: 'flying', holding: 'holding' } as const
export type HookState = (typeof HookState)[keyof typeof HookState]

export type Point = { x: number; y: number }

export type Swing = {
  ball: Point & { vx: number; vy: number; spin: number }
  hook: Point & { state: HookState }
  rope: number
  /** How fast the pointer is carrying the hook. */
  pull: Point
}

export type Room = { width: number; height: number }

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)

/** A ball at the top of the window, about to drop in. */
export const createSwing = ({ width }: Room): Swing => ({
  ball: { x: width / 2, y: BALL_RADIUS, vx: 0, vy: 0, spin: 0 },
  hook: { x: 0, y: 0, state: HookState.away },
  rope: 0,
  pull: { x: 0, y: 0 },
})

/** Fires the hook out of the ball. It flies to the pointer and holds on to it. */
export function fireHook({ ball, hook, pull }: Swing) {
  hook.x = ball.x
  hook.y = ball.y
  hook.state = HookState.flying
  pull.x = pull.y = 0
}

/** Lets the ball go, with whatever speed it had. */
export function letGo({ hook }: Swing) {
  hook.state = HookState.away
}

function moveHook(swing: Swing, pointer: Point, dt: number) {
  const { ball, hook, pull } = swing
  if (hook.state === HookState.flying) {
    const dx = pointer.x - hook.x
    const dy = pointer.y - hook.y
    const left = Math.hypot(dx, dy)
    const move = HOOK_SPEED * dt
    if (left > move) {
      hook.x += (dx / left) * move
      hook.y += (dy / left) * move
      return
    }
    hook.state = HookState.holding
    swing.rope = Math.max(ROPE_PX, Math.hypot(ball.x - pointer.x, ball.y - pointer.y))
  } else if (hook.state === HookState.holding) {
    pull.x += ((pointer.x - hook.x) / dt - pull.x) * PULL_SMOOTHING
    pull.y += ((pointer.y - hook.y) / dt - pull.y) * PULL_SMOOTHING
  }
  hook.x = pointer.x
  hook.y = pointer.y
}

/** Keeps the ball on the end of the rope, taking away any speed that would stretch it. */
function pullRope(swing: Swing, dt: number) {
  const { ball, hook, pull } = swing
  if (hook.state !== HookState.holding) return
  swing.rope = Math.max(ROPE_PX, swing.rope - REEL_SPEED * dt)
  const dx = ball.x - hook.x
  const dy = ball.y - hook.y
  const length = Math.hypot(dx, dy)
  if (length <= swing.rope) return
  const nx = dx / length
  const ny = dy / length
  ball.x = hook.x + nx * swing.rope
  ball.y = hook.y + ny * swing.rope
  const outward = (ball.vx - pull.x) * nx + (ball.vy - pull.y) * ny
  if (outward <= 0) return
  ball.vx -= outward * nx
  ball.vy -= outward * ny
}

function stayInside({ ball }: Swing, { width, height }: Room, dt: number) {
  const x = clamp(ball.x, BALL_RADIUS, Math.max(BALL_RADIUS, width - BALL_RADIUS))
  const y = clamp(ball.y, BALL_RADIUS, Math.max(BALL_RADIUS, height - BALL_RADIUS))
  if (x !== ball.x) ball.vx *= -BOUNCE
  if (y !== ball.y) ball.vy *= -BOUNCE
  if (y < ball.y) ball.vx *= FLOOR_GRIP ** (dt * 60)
  ball.x = x
  ball.y = y
}

/** Moves everything on by `dt` seconds, in place: this runs every frame. */
export function stepSwing(swing: Swing, pointer: Point, room: Room, dt: number) {
  if (dt <= 0) return
  const { ball } = swing
  moveHook(swing, pointer, dt)
  ball.vy += GRAVITY * dt
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt
  pullRope(swing, dt)
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed
    ball.vy *= MAX_SPEED / speed
  }
  stayInside(swing, room, dt)
  ball.spin += ball.vx * dt * SPIN_PER_PX
}

/** Reduced motion: the ball hangs straight down from the pointer, with no swing and no flight. */
export function hangStill({ ball, hook }: Swing, pointer: Point, { width, height }: Room) {
  hook.x = pointer.x
  hook.y = pointer.y
  hook.state = HookState.holding
  ball.x = clamp(pointer.x, BALL_RADIUS, Math.max(BALL_RADIUS, width - BALL_RADIUS))
  ball.y = clamp(pointer.y + ROPE_PX, BALL_RADIUS, Math.max(BALL_RADIUS, height - BALL_RADIUS))
}
