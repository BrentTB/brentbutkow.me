import { describe, it, expect } from 'vitest'
import { pathLength, resamplePath } from './path'

describe('pathLength', () => {
  it('sums the segments', () => {
    expect(
      pathLength([
        { x: 0, y: 0 },
        { x: 3, y: 4 },
        { x: 3, y: 14 },
      ])
    ).toBeCloseTo(15, 6)
  })

  it('is zero for a degenerate path', () => {
    expect(pathLength([])).toBe(0)
    expect(pathLength([{ x: 5, y: 5 }])).toBe(0)
  })
})

describe('resamplePath', () => {
  const line = (len: number) => [
    { x: 0, y: 0 },
    { x: len, y: 0 },
  ]

  it('spaces points evenly along the path', () => {
    const out = resamplePath(line(100), 25, 100)
    expect(out.map((p) => p.x)).toEqual([0, 25, 50, 75, 100])
  })

  it('keeps the endpoint the player actually aimed at', () => {
    // 100 doesn't divide evenly by 30 — the tail must still land on 100.
    const out = resamplePath(line(100), 30, 100)
    expect(out[out.length - 1].x).toBeCloseTo(100, 6)
  })

  it('widens the spacing rather than cutting a long path short', () => {
    // Silently truncating would send the ship somewhere the player didn't draw.
    const out = resamplePath(line(10000), 25, 10)
    expect(out.length).toBeLessThanOrEqual(10)
    expect(out[out.length - 1].x).toBeCloseTo(10000, 6)
  })

  it('preserves shape — a corner survives, it does not collapse to a chord', () => {
    const out = resamplePath(
      [
        { x: 0, y: 0 },
        { x: 0, y: 100 },
        { x: 100, y: 100 },
      ],
      25,
      100
    )
    expect(pathLength(out)).toBeCloseTo(200, 4)
    expect(out.some((p) => p.x === 0 && p.y > 0)).toBe(true)
  })

  it('passes a degenerate path straight through', () => {
    expect(resamplePath([{ x: 1, y: 2 }], 25, 100)).toEqual([{ x: 1, y: 2 }])
    expect(
      resamplePath(
        [
          { x: 1, y: 2 },
          { x: 1, y: 2 },
        ],
        25,
        100
      )
    ).toEqual([{ x: 1, y: 2 }])
  })
})
