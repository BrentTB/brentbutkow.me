// Tolerance-tests the deterministic trig against Math.* — the polynomials must stay accurate
// enough that gameplay can't tell the difference, while their results (unlike Math.*'s) are
// bit-identical across browsers.

import { describe, it, expect } from 'vitest'
import { detAtan2, detCos, detSin, normalizeAngle } from './det-trig'

describe('normalizeAngle', () => {
  it('wraps into [-π, π)', () => {
    expect(normalizeAngle(0)).toBe(0)
    expect(normalizeAngle(Math.PI)).toBe(-Math.PI)
    expect(normalizeAngle(-Math.PI)).toBe(-Math.PI)
    expect(normalizeAngle(3 * Math.PI)).toBeCloseTo(-Math.PI, 10)
    expect(normalizeAngle(2 * Math.PI + 0.5)).toBeCloseTo(0.5, 10)
    expect(normalizeAngle(-7.5 * Math.PI)).toBeGreaterThanOrEqual(-Math.PI)
    expect(normalizeAngle(-7.5 * Math.PI)).toBeLessThan(Math.PI)
  })

  it('stays in range for angles far outside one turn', () => {
    for (const a of [1e4, -1e4, 123456.789]) {
      const r = normalizeAngle(a)
      expect(r).toBeGreaterThanOrEqual(-Math.PI)
      expect(r).toBeLessThan(Math.PI)
    }
  })
})

describe('detSin / detCos', () => {
  it('tracks Math.sin/Math.cos within 1e-6 across many turns', () => {
    for (let a = -12; a <= 12; a += 0.0173) {
      expect(Math.abs(detSin(a) - Math.sin(a))).toBeLessThan(1e-6)
      expect(Math.abs(detCos(a) - Math.cos(a))).toBeLessThan(1e-6)
    }
  })

  it('is exact at zero and near-exact at the fold boundary', () => {
    expect(detSin(0)).toBe(0)
    expect(detCos(0)).toBeCloseTo(1, 7)
  })
})

describe('detAtan2', () => {
  it('tracks Math.atan2 within 1e-5 across all octants', () => {
    for (let y = -5; y <= 5; y += 0.37) {
      for (let x = -5; x <= 5; x += 0.37) {
        if (x === 0 && y === 0) continue
        expect(Math.abs(detAtan2(y, x) - Math.atan2(y, x))).toBeLessThan(1e-5)
      }
    }
  })

  it('handles axis-aligned inputs and the origin', () => {
    expect(detAtan2(0, 0)).toBe(0)
    expect(detAtan2(0, 1)).toBe(0)
    expect(detAtan2(1, 0)).toBeCloseTo(Math.PI / 2, 6)
    expect(detAtan2(-1, 0)).toBeCloseTo(-Math.PI / 2, 6)
    expect(detAtan2(0, -1)).toBeCloseTo(Math.PI, 6)
  })
})
