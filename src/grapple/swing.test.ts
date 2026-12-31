import { describe, expect, it } from 'vitest'
import {
  BALL_RADIUS,
  createSwing,
  fireHook,
  hangStill,
  HookState,
  letGo,
  Point,
  ROPE_PX,
  stepSwing,
  Swing,
} from './swing'

const room = { width: 1000, height: 700 }
const FRAME = 1 / 60
const run = (swing: Swing, pointer: Point, frames: number) => {
  for (let i = 0; i < frames; i++) stepSwing(swing, pointer, room, FRAME)
}
const ropeOut = ({ ball, hook }: Swing) => Math.hypot(ball.x - hook.x, ball.y - hook.y)

describe('stepSwing', () => {
  it('drops the ball to the floor, where it comes to rest', () => {
    const swing = createSwing(room)
    run(swing, { x: 0, y: 0 }, 600)
    expect(swing.ball.y).toBeCloseTo(room.height - BALL_RADIUS, 0)
    expect(swing.ball.x).toBe(room.width / 2)
  })

  it('flies the hook to the pointer, then reels the ball in below it', () => {
    const swing = createSwing(room)
    const pointer = { x: 200, y: 300 }
    run(swing, pointer, 120)
    fireHook(swing)
    run(swing, pointer, 1)
    expect(swing.hook.state).toBe(HookState.flying)
    run(swing, pointer, 1200)
    expect(swing.hook).toMatchObject({ ...pointer, state: HookState.holding })
    expect(ropeOut(swing)).toBeLessThanOrEqual(ROPE_PX + 0.01)
    expect(swing.ball.y).toBeGreaterThan(pointer.y)
  })

  it('never stretches the rope, however fast the pointer moves', () => {
    const swing = createSwing(room)
    const pointer = { x: 500, y: 200 }
    fireHook(swing)
    run(swing, pointer, 120)
    for (let i = 0; i < 300; i++) {
      pointer.x = 500 + Math.sin(i / 4) * 300
      stepSwing(swing, pointer, room, FRAME)
      expect(ropeOut(swing)).toBeLessThanOrEqual(swing.rope + 0.01)
    }
  })

  it('throws the ball the way the pointer was going', () => {
    const swing = createSwing(room)
    const pointer = { x: 200, y: 300 }
    fireHook(swing)
    run(swing, pointer, 600)
    for (let i = 0; i < 15; i++) {
      pointer.x += 20
      stepSwing(swing, pointer, room, FRAME)
    }
    letGo(swing)
    const { x } = swing.ball
    run(swing, pointer, 10)
    expect(swing.hook.state).toBe(HookState.away)
    expect(swing.ball.x).toBeGreaterThan(x + 50)
  })

  it('keeps the ball in the window, even one too small to hold it', () => {
    const swing = createSwing(room)
    const pointer = { x: 0, y: 0 }
    fireHook(swing)
    for (let i = 0; i < 600; i++) {
      pointer.x = i % 40 < 20 ? 0 : room.width
      pointer.y = i % 30 < 15 ? 0 : room.height
      stepSwing(swing, pointer, room, FRAME)
      expect(swing.ball.x).toBeGreaterThanOrEqual(BALL_RADIUS)
      expect(swing.ball.x).toBeLessThanOrEqual(room.width - BALL_RADIUS)
      expect(swing.ball.y).toBeGreaterThanOrEqual(BALL_RADIUS)
      expect(swing.ball.y).toBeLessThanOrEqual(room.height - BALL_RADIUS)
    }
    stepSwing(swing, pointer, { width: 0, height: 0 }, FRAME)
    expect(swing.ball).toMatchObject({ x: BALL_RADIUS, y: BALL_RADIUS })
  })

  it('stays put for a frame that took no time', () => {
    const swing = createSwing(room)
    fireHook(swing)
    const before = structuredClone(swing)
    stepSwing(swing, { x: 10, y: 10 }, room, 0)
    expect(swing).toEqual(before)
  })
})

it('hangs straight down under reduced motion', () => {
  const swing = createSwing(room)
  hangStill(swing, { x: 300, y: 100 }, room)
  expect(swing.ball).toMatchObject({ x: 300, y: 100 + ROPE_PX, vx: 0, vy: 0 })
})
