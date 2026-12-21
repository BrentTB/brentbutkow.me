import { describe, expect, it } from 'vitest'
import { mapSeats, swapSeats } from './swap-seats'

describe('swapSeats', () => {
  it('moves each profile to the other seat', () => {
    const players = { one: { name: 'Brent', rgb: '1' }, two: { name: 'Sam', rgb: '2' } }
    expect(swapSeats(players, ['one', 'two'])).toEqual({
      one: { name: 'Sam', rgb: '2' },
      two: { name: 'Brent', rgb: '1' },
    })
  })

  it('leaves the original record untouched', () => {
    const players = { one: 'a', two: 'b' }
    swapSeats(players, ['one', 'two'])
    expect(players).toEqual({ one: 'a', two: 'b' })
  })

  it('mapSeats renders both seats in order with their index', () => {
    expect(mapSeats(['one', 'two'], (slot, index) => `${slot}${index}`)).toEqual(['one0', 'two1'])
  })
})
