import { describe, expect, it } from 'vitest'
import type { Debris } from '../debris/find-debris'
import { chooseGround, flatten, isInTheWay, planDrive } from './route'

const piece = (left: number, top: number, width = 40, height = 20): Debris => ({
  source: document.createElement('p'),
  text: 'x',
  left,
  top,
  width,
  height,
})
const TANK = { width: 200, height: 100 }
const HULL = 150
const VIEW = { top: 0, bottom: 700 }

describe('chooseGround', () => {
  it('runs along the line with the most text on it', () => {
    const busy = [piece(0, 300), piece(50, 300), piece(100, 300)]
    expect(chooseGround([piece(0, 600), ...busy], TANK.height, VIEW)).toBe(320)
  })

  it('stays inside what can be seen', () => {
    const debris = [piece(0, 10), piece(0, 300, 10), piece(0, 650), piece(50, 650)]
    expect(chooseGround(debris, TANK.height, { top: 0, bottom: 400 })).toBe(320)
  })

  it('still finds somewhere to drive on a page with no text', () => {
    const ground = chooseGround([], TANK.height, VIEW)
    expect(ground).toBeLessThanOrEqual(VIEW.bottom)
    expect(ground - TANK.height).toBeGreaterThanOrEqual(VIEW.top)
  })
})

describe('isInTheWay', () => {
  it('takes what the tank covers, and nothing above, below or bigger than it', () => {
    expect(isInTheWay(piece(0, 280), 300, TANK.height)).toBe(true)
    expect(isInTheWay(piece(0, 150), 300, TANK.height)).toBe(false)
    expect(isInTheWay(piece(0, 310), 300, TANK.height)).toBe(false)
    expect(isInTheWay(piece(0, 190, 40, TANK.height + 10), 300, TANK.height)).toBe(false)
  })
})

describe('flatten', () => {
  const flatFrom = (target: Debris, pageWidth: number) => {
    const drive = planDrive(pageWidth, TANK.width)
    const frames = flatten(target, drive, HULL)
    return { drive, frames, offsets: frames.map(({ offset }) => offset as number) }
  }

  it.each([375, 1440, 5000])('starts and ends upright, in order, at %i wide', (pageWidth) => {
    for (const left of [-20, 0, pageWidth / 2, pageWidth - 10]) {
      const { frames, offsets } = flatFrom(piece(left, 0), pageWidth)
      expect(frames[0].transform).toBe(frames.at(-1)?.transform)
      expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
      expect(offsets[0]).toBe(0)
      expect(offsets.at(-1)).toBe(1)
      // The bounce has finished before the copies are taken away.
      expect(offsets.at(-2)).toBeLessThanOrEqual(1)
    }
  })

  it('goes down as the hull arrives and stays down until the tank has gone by', () => {
    const target = piece(500, 0)
    const { drive, offsets } = flatFrom(target, 1000)
    const tankLeftAt = (offset: number) =>
      ((offset * drive.total) / drive.driveMs) * (1000 + TANK.width) - TANK.width
    expect(tankLeftAt(offsets[1]) + HULL).toBeCloseTo(target.left)
    expect(tankLeftAt(offsets[2]) + HULL).toBeCloseTo(target.left + target.width)
    expect(tankLeftAt(offsets[3])).toBeGreaterThan(target.left + target.width)
  })
})
