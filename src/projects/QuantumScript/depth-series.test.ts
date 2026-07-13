import { describe, expect, it } from 'vitest'
import { DepthSeries } from './depth-series'

describe('DepthSeries', () => {
  it('keeps min/max envelopes per sample until the capacity is reached', () => {
    const series = new DepthSeries(8)
    series.push(3, 5)
    series.push(2, 7)
    expect(series.buckets()).toEqual([
      { min: 3, max: 5 },
      { min: 2, max: 7 },
    ])
    expect(series.count()).toBe(2)
    expect(series.peakDepth()).toBe(7)
  })

  it('merges pairwise and doubles the span when full — memory stays bounded', () => {
    const series = new DepthSeries(4)
    for (let i = 1; i <= 4; i++) series.push(i, i)
    // Capacity hit: [1,1][2,2][3,3][4,4] merged to [1..2][3..4].
    expect(series.buckets()).toEqual([
      { min: 1, max: 2 },
      { min: 3, max: 4 },
    ])
    // The next two samples fill ONE bucket (span is now 2), exposed as a partial until complete.
    series.push(9, 9)
    expect(series.buckets()).toEqual([
      { min: 1, max: 2 },
      { min: 3, max: 4 },
      { min: 9, max: 9 },
    ])
    series.push(8, 10)
    expect(series.buckets()).toEqual([
      { min: 1, max: 2 },
      { min: 3, max: 4 },
      { min: 8, max: 10 },
    ])
  })

  it('never exceeds its capacity no matter how many samples arrive', () => {
    const series = new DepthSeries(16)
    for (let i = 0; i < 10_000; i++) series.push(i % 100, i % 100)
    expect(series.buckets().length).toBeLessThanOrEqual(16)
    expect(series.count()).toBe(10_000)
    expect(series.peakDepth()).toBe(99)
  })

  it('clear resets everything', () => {
    const series = new DepthSeries(4)
    series.push(5, 5)
    series.clear()
    expect(series.buckets()).toEqual([])
    expect(series.count()).toBe(0)
    expect(series.peakDepth()).toBe(0)
  })
})
