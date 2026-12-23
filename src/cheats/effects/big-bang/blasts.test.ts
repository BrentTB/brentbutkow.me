import { describe, expect, it } from 'vitest'
import { seededRng } from '../../../utils/rng'
import { planBlasts, planTimeline, shardFlight } from './blasts'
import type { Debris } from '../debris/find-debris'

const piece = (left: number, top: number): Debris => ({
  source: document.createElement('p'),
  text: 'x',
  left,
  top,
  width: 10,
  height: 10,
})

describe('planBlasts', () => {
  it('groups neighbours and goes off in reading order', () => {
    const blasts = planBlasts([piece(900, 500), piece(900, 0), piece(0, 0), piece(20, 0)])
    expect(blasts.map(({ debris }) => debris.length)).toEqual([2, 1, 1])
    expect(blasts.map(({ y }) => y)).toEqual([5, 5, 505])
    expect(blasts[0].x).toBe(15)
  })
})

describe('planTimeline', () => {
  it.each([1, 8, 60])('repairs %i blasts only after the last one', (count) => {
    const { blastAt, repairAt, total } = planTimeline(count)
    expect(blastAt).toHaveLength(count)
    expect(Math.min(...repairAt)).toBeGreaterThan(Math.max(...blastAt))
    expect(total).toBeGreaterThan(Math.max(...repairAt))
  })

  it('does not take ever longer on a full page', () => {
    expect(planTimeline(200).total).toBeLessThan(planTimeline(8).total * 2)
  })
})

describe('shardFlight', () => {
  it('starts and ends in place, with its steps in order', () => {
    const { blastAt, repairAt, total } = planTimeline(3)
    const [blast] = planBlasts([piece(0, 0), piece(100, 50)])
    const frames = shardFlight(blast.debris[0], blast, blastAt[2], repairAt[2], total, seededRng(1))
    expect(frames[0].transform).toBe(frames.at(-1)?.transform)
    expect(frames[2].transform).not.toBe(frames[0].transform)
    const offsets = frames.map(({ offset }) => offset as number)
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
    expect(offsets[0]).toBe(0)
    expect(offsets.at(-1)).toBe(1)
  })
})
