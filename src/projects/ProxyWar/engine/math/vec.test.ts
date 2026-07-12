import { describe, it, expect } from 'vitest'
import { clamp, dist } from './vec'

describe('clamp', () => {
  it('bounds values and passes in-range ones through', () => {
    expect(clamp(5, 0, 1)).toBe(1)
    expect(clamp(-5, 0, 1)).toBe(0)
    expect(clamp(0.5, 0, 1)).toBe(0.5)
    expect(clamp(0, 0, 1)).toBe(0)
    expect(clamp(1, 0, 1)).toBe(1)
  })
})

describe('dist', () => {
  it('measures euclidean distance', () => {
    expect(dist(0, 0, 3, 4)).toBe(5)
    expect(dist(1, 1, 1, 1)).toBe(0)
    expect(dist(-3, 0, 0, -4)).toBe(5)
  })
})
