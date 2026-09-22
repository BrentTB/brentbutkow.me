import { describe, it, expect } from 'vitest'
import { steerToward } from './steering'

describe('steerToward', () => {
  it('holds a heading already aimed at the target', () => {
    const h = steerToward({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 100, y: 0 }, 2, 0.1)
    expect(h.x).toBeCloseTo(1, 6)
    expect(h.y).toBeCloseTo(0, 6)
  })

  it('turns toward the target but is capped — no snap in one step', () => {
    // Heading +x, target due +y: one step bends toward +y without flipping onto it.
    const h = steerToward({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 100 }, 2, 0.1)
    expect(h.y).toBeGreaterThan(0) // turned toward +y
    expect(h.x).toBeGreaterThan(h.y) // but still mostly forward — capped
    expect(Math.hypot(h.x, h.y)).toBeCloseTo(1) // stays a unit vector
  })

  it('converges onto the target heading over many steps', () => {
    let h = { x: 1, y: 0 }
    for (let i = 0; i < 200; i++) h = steerToward({ x: 0, y: 0 }, h, { x: 0, y: 100 }, 4, 0.1)
    expect(h.x).toBeCloseTo(0, 2)
    expect(h.y).toBeCloseTo(1, 2)
  })

  // Regression: this used to lerp the two direction vectors and normalise the
  // result. At exactly 180° the blend of two opposed unit vectors stays collinear
  // with them, so normalising snapped it back and the heading never came about —
  // it stayed pinned the wrong way forever. A ship sent back the way it came, or
  // an enemy whose target crossed directly behind it, locked up.
  it('comes about from a dead-opposite heading instead of locking up', () => {
    // Heading +y, target due −y: the exact degenerate case.
    const one = steerToward({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -100 }, 4, 0.1)
    expect(one.y).toBeLessThan(1) // actually began to turn
    expect(Math.hypot(one.x, one.y)).toBeCloseTo(1, 6)

    let h = { x: 0, y: 1 }
    for (let i = 0; i < 200; i++) h = steerToward({ x: 0, y: 0 }, h, { x: 0, y: -100 }, 4, 0.1)
    expect(h.y).toBeCloseTo(-1, 2)
  })

  it('turns the short way round rather than the long way', () => {
    // Heading just past −x (below the axis), target due +x: the shortest turn
    // continues downward through −y, not back up through +y.
    const h = steerToward({ x: 0, y: 0 }, { x: -0.99, y: -0.14 }, { x: 100, y: 0 }, 4, 0.1)
    expect(h.y).toBeLessThan(-0.14)
  })
})
