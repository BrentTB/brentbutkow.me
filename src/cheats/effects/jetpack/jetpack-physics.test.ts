import { describe, expect, it } from 'vitest'
import {
  createBody,
  CRUISE_HANDLING,
  CURSOR_HANDLING,
  HOVER_THRUST,
  MAX_TILT,
  stepFall,
  stepFlight,
} from './jetpack-physics'

const FRAME = 1 / 60

describe('stepFlight', () => {
  it.each([CURSOR_HANDLING, CRUISE_HANDLING])('settles exactly on its target', (handling) => {
    const body = createBody(0, 0)
    for (let i = 0; i < 240; i++) stepFlight(body, 500, 300, handling, FRAME)
    expect(body.x).toBeCloseTo(500, 0)
    expect(body.y).toBeCloseTo(300, 0)
    expect(body.tilt).toBeCloseTo(0, 2)
    expect(body.thrust).toBeCloseTo(HOVER_THRUST, 2)
  })

  it('leans the way it flies and burns harder than at a hover', () => {
    const body = createBody(0, 0)
    for (let i = 0; i < 4; i++) stepFlight(body, 800, 0, CURSOR_HANDLING, FRAME)
    expect(body.tilt).toBeGreaterThan(0)
    expect(body.tilt).toBeLessThanOrEqual(MAX_TILT)
    expect(body.thrust).toBeGreaterThan(HOVER_THRUST)
  })

  it('stays under control when a frame takes a long time', () => {
    const body = createBody(0, 0)
    for (let i = 0; i < 60; i++) stepFlight(body, 500, 0, CURSOR_HANDLING, 0.25)
    expect(body.x).toBeCloseTo(500, 0)
  })
})

describe('stepFall', () => {
  it('bounces, then rests on the floor', () => {
    const floor = 600
    const body = createBody(100, 0)
    let bounced = false
    let rested = false
    for (let i = 0; i < 600 && !rested; i++) {
      rested = stepFall(body, floor, FRAME)
      bounced ||= body.vy < 0
      expect(body.y).toBeLessThanOrEqual(floor)
    }
    expect(bounced).toBe(true)
    expect(rested).toBe(true)
    expect(body.y).toBe(floor)
  })
})
