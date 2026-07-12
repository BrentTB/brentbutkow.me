import { describe, it, expect } from 'vitest'
import { SeededRandom, deriveSeed, splitmix32 } from './random'

describe('SeededRandom', () => {
  it('produces the identical sequence for the identical seed', () => {
    const a = new SeededRandom(42)
    const b = new SeededRandom(42)
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next())
  })

  it('stays in [0, 1) and is not degenerate', () => {
    const rng = new SeededRandom(7)
    let sum = 0
    for (let i = 0; i < 10000; i++) {
      const v = rng.next()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
      sum += v
    }
    expect(sum / 10000).toBeGreaterThan(0.45)
    expect(sum / 10000).toBeLessThan(0.55)
  })

  it('resumes the exact sequence from a state snapshot', () => {
    const rng = new SeededRandom(123)
    rng.next()
    const snapshot = rng.getState()
    const expected = [rng.next(), rng.next(), rng.next()]
    const resumed = new SeededRandom(0)
    resumed.setState(snapshot)
    expect([resumed.next(), resumed.next(), resumed.next()]).toEqual(expected)
  })

  it('range() respects bounds', () => {
    const rng = new SeededRandom(9)
    for (let i = 0; i < 1000; i++) {
      const v = rng.range(-5, 5)
      expect(v).toBeGreaterThanOrEqual(-5)
      expect(v).toBeLessThan(5)
    }
  })
})

describe('splitmix32 streams', () => {
  it('matches SeededRandom for the same seed (one algorithm, two shapes)', () => {
    const stream = splitmix32(42)
    const rng = new SeededRandom(42)
    for (let i = 0; i < 20; i++) expect(stream()).toBe(rng.next())
  })

  it('deriveSeed decorrelates per-consumer streams from one match seed', () => {
    const seeds = [0, 1, 2].map((i) => deriveSeed(42, i))
    expect(new Set(seeds).size).toBe(3)
    const [a, b] = [splitmix32(seeds[0]), splitmix32(seeds[1])]
    const firstTen = { a: [] as number[], b: [] as number[] }
    for (let i = 0; i < 10; i++) {
      firstTen.a.push(a())
      firstTen.b.push(b())
    }
    expect(firstTen.a).not.toEqual(firstTen.b)
  })
})
