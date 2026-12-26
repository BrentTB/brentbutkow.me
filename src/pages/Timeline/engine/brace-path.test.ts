import { describe, expect, it } from 'vitest'
import { braceReach, bracePath } from './brace-path'
import { CURL, TIP_HALF } from './layout'

const full = {
  braceTop: 100,
  braceBottom: 200,
  openTop: false,
  openBottom: false,
  pinch: 1,
  heads: false,
  tipY: 150,
}
const pointsOf = (path: string) =>
  [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({ x: +x, y: +y }))

describe('bracePath', () => {
  it('never doubles back on itself, however short the brace', () => {
    const height = 8
    const pinch = height / (2 * CURL + 2 * TIP_HALF)
    const short = { ...full, braceBottom: full.braceTop + height, pinch, tipY: full.braceTop + 4 }
    for (const shape of [full, short]) {
      const ys = pointsOf(bracePath(shape, 0)).map(({ y }) => y)
      ys.slice(1).forEach((y, index) => expect(y).toBeGreaterThanOrEqual(ys[index] - 1e-9))
      expect(ys[0]).toBe(shape.braceTop)
      expect(ys[ys.length - 1]).toBe(shape.braceBottom)
    }
  })

  it('reaches out to its line at the tip, or at the top for a job with projects', () => {
    const furthest = (shape: typeof full) =>
      pointsOf(bracePath(shape, 0)).reduce((far, point) => (point.x > far.x ? point : far))
    expect(furthest(full)).toEqual({ x: braceReach(false), y: full.tipY })
    expect(furthest({ ...full, heads: true })).toEqual({ x: braceReach(true), y: full.braceTop })
  })

  it('leaves off the curl at an open end', () => {
    const lefts = (shape: typeof full) =>
      pointsOf(bracePath(shape, 0)).filter(({ x }) => x === 0).length
    expect(lefts(full)).toBe(2)
    expect(lefts({ ...full, openTop: true })).toBe(1)
    expect(lefts({ ...full, openTop: true, openBottom: true })).toBe(0)
    expect(lefts({ ...full, openTop: true, heads: true })).toBe(1)
  })
})
