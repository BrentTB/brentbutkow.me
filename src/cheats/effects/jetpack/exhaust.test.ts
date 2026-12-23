import { describe, expect, it } from 'vitest'
import { burn, createExhaust, stepExhaust } from './exhaust'

const middle = () => 0.5
const alive = (exhaust: ReturnType<typeof createExhaust>) =>
  exhaust.sparks.filter(({ age, life }) => age < life)

describe('exhaust', () => {
  it('starts empty and burns downwards from an upright nozzle', () => {
    const exhaust = createExhaust()
    expect(alive(exhaust)).toHaveLength(0)
    burn(exhaust, 0, 0, 0, 0, 0, 1, 0.1, middle)
    expect(alive(exhaust).length).toBeGreaterThan(0)
    expect(alive(exhaust).every(({ vx, vy }) => Math.abs(vx) < 1e-6 && vy > 0)).toBe(true)
  })

  it('spreads sparks along the path flown since the last frame', () => {
    const exhaust = createExhaust()
    burn(exhaust, 0, 0, 100, 0, 0, 1, 0.1, middle)
    const xs = alive(exhaust).map(({ x }) => x)
    expect(new Set(xs).size).toBe(xs.length)
    expect(Math.max(...xs)).toBeCloseTo(100)
  })

  it('reuses its sparks however long it burns, and they all go out', () => {
    const exhaust = createExhaust()
    const size = exhaust.sparks.length
    for (let i = 0; i < 100; i++) burn(exhaust, 0, 0, 0, 0, 0, 1, 0.1, middle)
    expect(exhaust.sparks).toHaveLength(size)
    for (let i = 0; i < 60; i++) stepExhaust(exhaust, 0.05)
    expect(alive(exhaust)).toHaveLength(0)
  })
})
