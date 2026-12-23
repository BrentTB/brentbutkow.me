import { describe, expect, it } from 'vitest'
import { CATCH_SHARE, Chase, LOSE_SHARE, stepChase, TOP_SPEED } from './searchlight-chase'

const RADIUS = 200
const FRAME = 1 / 60
const ROUTE = { x: 500, y: 300 }
const idle = (): Chase => ({ locked: false, x: 0, y: 0 })

/** Moves the mouse right at a steady speed from the light's centre, and returns the chase after. */
function run(chase: Chase, pixelsPerSecond: number, seconds: number) {
  const mouse = { x: ROUTE.x + chase.x, y: ROUTE.y + chase.y }
  for (let time = 0; time < seconds; time += FRAME) {
    mouse.x += pixelsPerSecond * FRAME
    stepChase(chase, ROUTE, mouse, RADIUS, FRAME)
  }
  return { chase, mouse }
}

describe('stepChase', () => {
  it('only catches a mouse well inside the light', () => {
    const edge = idle()
    stepChase(edge, ROUTE, { x: ROUTE.x + RADIUS * CATCH_SHARE + 1, y: ROUTE.y }, RADIUS, FRAME)
    expect(edge.locked).toBe(false)
    const middle = idle()
    stepChase(middle, ROUTE, { x: ROUTE.x + RADIUS * CATCH_SHARE - 1, y: ROUTE.y }, RADIUS, FRAME)
    expect(middle.locked).toBe(true)
  })

  it('settles on a mouse that keeps still', () => {
    const chase = idle()
    const mouse = { x: ROUTE.x + 40, y: ROUTE.y - 30 }
    for (let frame = 0; frame < 180; frame++) stepChase(chase, ROUTE, mouse, RADIUS, FRAME)
    expect(chase.locked).toBe(true)
    expect(chase.x).toBeCloseTo(40, 0)
    expect(chase.y).toBeCloseTo(-30, 0)
  })

  it('keeps up with a slow mouse', () => {
    const { chase, mouse } = run(idle(), TOP_SPEED * 0.6, 3)
    expect(chase.locked).toBe(true)
    expect(mouse.x - ROUTE.x - chase.x).toBeLessThan(RADIUS * LOSE_SHARE)
  })

  it('loses a fast one, then drifts back to its route', () => {
    const { chase } = run(idle(), TOP_SPEED * 3, 0.5)
    expect(chase.locked).toBe(false)
    expect(chase.x).toBeGreaterThan(0)
    const strayed = chase.x
    stepChase(chase, ROUTE, null, RADIUS, FRAME)
    expect(chase.x).toBeGreaterThan(strayed * 0.9)
    for (let frame = 0; frame < 600; frame++) stepChase(chase, ROUTE, null, RADIUS, FRAME)
    expect(chase.x).toBeCloseTo(0, 0)
  })

  it('lets go when the mouse leaves the page', () => {
    const chase = { locked: true, x: 10, y: 10 }
    stepChase(chase, ROUTE, null, RADIUS, FRAME)
    expect(chase.locked).toBe(false)
    expect(Number.isFinite(chase.x)).toBe(true)
  })
})
