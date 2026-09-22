import { describe, it, expect } from 'vitest'
import { moveGesture, releaseGesture, tryGrabShip } from './move-gesture'
import { PATH } from '../data'
import { pathLength } from '../engine/math/path'
import type { Vec2 } from '../engine/types'

const SHIP = { x: 1000, y: 1000 }

// Builds a gesture from a press on the ship plus a screen-space stroke.
function stroke(points: Vec2[]) {
  let g = tryGrabShip(SHIP, SHIP, points[0])!
  for (const p of points.slice(1)) g = moveGesture(g, p)
  return g
}

describe('tryGrabShip', () => {
  it('grabs a press on the ship', () => {
    expect(tryGrabShip(SHIP, SHIP, { x: 0, y: 0 })).not.toBeNull()
  })

  it('lets a press away from the ship fall through to ability handling', () => {
    expect(tryGrabShip({ x: 1400, y: 1000 }, SHIP, { x: 0, y: 0 })).toBeNull()
  })
})

describe('releaseGesture', () => {
  it('treats a barely-moved press as an ability tap, so enemies on the ship stay targetable', () => {
    const g = stroke([
      { x: 0, y: 0 },
      { x: 3, y: 2 },
    ])
    expect(releaseGesture(g, SHIP, 1)).toEqual({ tapWorld: SHIP })
  })

  it('measures the stroke along its arc, so a loop back to the start is not a tap', () => {
    // A circle ends where it began; start-to-end distance would read as zero.
    const loop: Vec2[] = Array.from({ length: 24 }, (_, i) => ({
      x: Math.cos((i / 12) * Math.PI) * 40 - 40,
      y: Math.sin((i / 12) * Math.PI) * 40,
    }))
    const result = releaseGesture(stroke([...loop, loop[0]]), SHIP, 1)
    expect('path' in result).toBe(true)
  })

  it('anchors the drawn shape to the ship, in world units', () => {
    const result = releaseGesture(
      stroke([
        { x: 50, y: 50 },
        { x: 150, y: 50 },
      ]),
      SHIP,
      1
    )
    if (!('path' in result)) throw new Error('expected a path')
    // The press point maps to the ship itself, whatever the screen coords were.
    expect(result.path[0]).toEqual(SHIP)
    expect(result.path[result.path.length - 1]).toEqual({ x: SHIP.x + 100, y: SHIP.y })
  })

  it('scales screen pixels into world units by the camera zoom', () => {
    const drag: Vec2[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ]
    const zoomedIn = releaseGesture(stroke(drag), SHIP, 2)
    if (!('path' in zoomedIn)) throw new Error('expected a path')
    // Zoomed in, 100 screen px covers half the world distance.
    expect(pathLength(zoomedIn.path)).toBeCloseTo(50, 4)
  })

  it('resamples to the configured spacing and cap', () => {
    const result = releaseGesture(
      stroke([
        { x: 0, y: 0 },
        { x: 4000, y: 0 },
      ]),
      SHIP,
      1
    )
    if (!('path' in result)) throw new Error('expected a path')
    expect(result.path.length).toBeLessThanOrEqual(PATH.maxPoints)
    // Full length preserved — a long draw is coarsened, never cut short.
    expect(pathLength(result.path)).toBeCloseTo(4000, 4)
  })
})

describe('releaseGesture — degenerate zoom', () => {
  // Regression: a canvas measures 0×0 until it has been laid out, and the zoom
  // derived from it is 0 or NaN. Dividing screen offsets by that produced a
  // non-finite path; one non-finite waypoint poisons the ship's position for the
  // rest of the run, since every later delta off a NaN coordinate is NaN too.
  const realDrag = () =>
    stroke([
      { x: 0, y: 0 },
      { x: 120, y: 0 },
    ])

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['NaN', NaN],
    ['Infinity', Infinity],
  ])('falls back to a tap rather than a non-finite path when zoom is %s', (_label, zoom) => {
    expect(releaseGesture(realDrag(), SHIP, zoom)).toEqual({ tapWorld: SHIP })
  })

  it('emits only finite coordinates at a usable zoom', () => {
    const result = releaseGesture(realDrag(), SHIP, 0.85)
    if (!('path' in result)) throw new Error('expected a path')
    for (const p of result.path) {
      expect(Number.isFinite(p.x)).toBe(true)
      expect(Number.isFinite(p.y)).toBe(true)
    }
  })
})
