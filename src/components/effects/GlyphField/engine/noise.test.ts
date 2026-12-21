import { describe, expect, it } from 'vitest'
import { fbm } from './noise'

describe('fbm', () => {
  it('is deterministic', () => {
    expect(fbm(12.34, 56.78)).toBe(fbm(12.34, 56.78))
  })

  it('stays within [-1, 1] and uses most of that range', () => {
    let min = Infinity
    let max = -Infinity
    for (let x = 0; x < 60; x += 0.37) {
      for (let y = 0; y < 60; y += 0.41) {
        const v = fbm(x, y)
        min = Math.min(min, v)
        max = Math.max(max, v)
      }
    }
    expect(min).toBeGreaterThanOrEqual(-1)
    expect(max).toBeLessThanOrEqual(1)
    expect(max - min).toBeGreaterThan(1.2)
  })

  it('is smooth: nearby points give nearby values', () => {
    for (let x = 0; x < 20; x += 0.9) {
      expect(Math.abs(fbm(x, 3) - fbm(x + 0.01, 3))).toBeLessThan(0.1)
    }
  })
})
