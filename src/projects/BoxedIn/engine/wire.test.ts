import { describe, expect, it } from 'vitest'
import { FULL_TABLE, cellCountOf, isOnBoard } from './board'
import { ORIENTATIONS } from './pieces'
import { PASS_WIRE, fromWire, toWire } from './wire'

const cellCount = cellCountOf(FULL_TABLE)

describe('the wire format', () => {
  it('round-trips every placement that fits on the board, and refuses every one that does not', () => {
    let refused = 0
    for (let wire = 0; wire < ORIENTATIONS.length * cellCount; wire++) {
      const orientation = Math.floor(wire / cellCount)
      const placement = { orientation, cell: wire % cellCount }
      const read = fromWire(FULL_TABLE, wire)
      if (read === null) refused++
      // Compared by hand: an expect() for each of 36,400 values takes seconds.
      const right = isOnBoard(FULL_TABLE, placement)
        ? read !== null && toWire(FULL_TABLE, read) === wire
        : read === null
      if (!right) throw new Error(`wire value ${wire} does not round-trip`)
    }
    expect(refused).toBeGreaterThan(0)
  })

  it('reads a pass, a fraction and an out-of-range value as no placement', () => {
    for (const wire of [PASS_WIRE, 1.5, NaN, ORIENTATIONS.length * cellCount]) {
      expect(fromWire(FULL_TABLE, wire)).toBeNull()
    }
  })
})
