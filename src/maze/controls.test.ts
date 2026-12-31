import { describe, expect, it } from 'vitest'
import { applyMoves, Move, moveForKey, stepOnce } from './controls'
import { START } from './data'

describe('moveForKey', () => {
  it('reads arrows and WASD, with caps lock on too', () => {
    expect(moveForKey('ArrowUp')).toBe(Move.forward)
    expect(moveForKey('W')).toBe(Move.forward)
    expect(moveForKey('d')).toBe(Move.right)
    expect(moveForKey('q')).toBeUndefined()
  })
})

describe('applyMoves', () => {
  it('returns the same player when nothing pulls either way, so nothing is redrawn', () => {
    expect(applyMoves(START, new Set(), 0.1)).toBe(START)
    expect(applyMoves(START, new Set([Move.forward, Move.back]), 0.1)).toBe(START)
  })

  it('walks and turns at once', () => {
    const next = applyMoves(START, new Set([Move.forward, Move.turnRight]), 0.1)
    expect(next.x).toBeGreaterThan(START.x)
    expect(next.angle).toBeGreaterThan(START.angle)
  })
})

describe('stepOnce', () => {
  it('moves by a fixed amount, and back again', () => {
    const there = stepOnce(START, Move.forward)
    expect(there.x).toBeGreaterThan(START.x)
    expect(stepOnce(there, Move.back)).toEqual(START)
    expect(stepOnce(stepOnce(START, Move.turnLeft), Move.turnRight)).toEqual(START)
  })
})
