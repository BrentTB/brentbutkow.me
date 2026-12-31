import { describe, expect, it } from 'vitest'
import {
  MAX_VISITED,
  parseProgress,
  VisitorAchievement,
} from '../achievements/visitor-achievements'
import { MAX_PRINTED_PAGES, slipCopy } from './data'
import { receipt, SLIP_WIDTH } from './receipt'

const now = new Date(2026, 11, 31, 14, 5, 9)
const print = (progress: object = {}, openMs = 0) =>
  receipt({ now, progress: parseProgress(JSON.stringify(progress)), openMs })

describe('receipt', () => {
  it('lists the pages that were visited, and the trophies', () => {
    const slip = print({
      visited: ['/', '/projects'],
      unlocked: [VisitorAchievement.nightOwl],
    }).join('\n')
    expect(slip).toMatch(/^~ +R0\.00$/m)
    expect(slip).toMatch(/^~\/projects +R0\.00$/m)
    expect(slip).toContain('Trophies (1 of')
  })

  it('still sells the home page to someone with nothing stored', () => {
    expect(print().join('\n')).toMatch(/^~ +R0\.00$/m)
  })

  it('never runs off the paper, whatever has been stored', () => {
    const visited = Array.from({ length: MAX_VISITED }, (_, index) => `/${'x'.repeat(90)}${index}`)
    const slip = print({ visited }, 1e9)
    expect(Math.max(...slip.map(({ length }) => length))).toBeLessThanOrEqual(SLIP_WIDTH)
    expect(slip.filter((row) => row.startsWith('~'))).toHaveLength(MAX_PRINTED_PAGES)
  })

  it('works out the VAT that is already in the price', () => {
    const slip = print().join('\n')
    expect(slip).toMatch(/TOTAL +R1\.50/)
    expect(slip).toMatch(/VAT @ 15% +R0\.20/)
  })

  it('counts at least a minute in store', () => {
    expect(print().join('\n')).toMatch(/Time in store +1 min/)
    expect(print({}, 12 * 60_000).join('\n')).toMatch(/Time in store +12 min/)
  })

  it('fits its copy across the paper', () => {
    for (const text of [slipCopy.shop, slipCopy.place, ...slipCopy.goodbye]) {
      expect(text.length).toBeLessThanOrEqual(SLIP_WIDTH)
    }
  })
})
