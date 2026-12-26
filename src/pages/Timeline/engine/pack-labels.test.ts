import { describe, expect, it } from 'vitest'
import { packLabels } from './pack-labels'

const GAP = 10

describe('packLabels', () => {
  it('leaves labels alone when they already fit', () => {
    const labels = [
      { desiredTop: 0, height: 20 },
      { desiredTop: 100, height: 20 },
    ]
    expect(packLabels(labels, GAP)).toEqual([0, 100])
  })

  it('spreads colliding labels evenly around the spot they share', () => {
    const labels = Array.from({ length: 3 }, () => ({ desiredTop: 200, height: 20 }))
    expect(packLabels(labels, GAP)).toEqual([170, 200, 230])
  })

  it('never overlaps, whatever the heights', () => {
    const labels = [40, 45, 50, 60, 300, 305].map((desiredTop, index) => ({
      desiredTop,
      height: 20 + index * 7,
    }))
    const tops = packLabels(labels, GAP)
    for (let i = 1; i < tops.length; i++) {
      expect(tops[i]).toBeGreaterThanOrEqual(tops[i - 1] + labels[i - 1].height + GAP - 1e-6)
    }
  })

  it('stops at the top of the page', () => {
    const labels = Array.from({ length: 4 }, () => ({ desiredTop: 5, height: 20 }))
    expect(packLabels(labels, GAP)).toEqual([0, 30, 60, 90])
  })
})
