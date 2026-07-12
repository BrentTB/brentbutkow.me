import { describe, it, expect } from 'vitest'
import { hashArenaState, stableStringify } from './recording'
import { makeState } from '../test-fixtures'

describe('stableStringify', () => {
  it('is key-order independent', () => {
    expect(stableStringify({ b: 1, a: [2, { d: 3, c: 4 }] })).toBe(
      stableStringify({ a: [2, { c: 4, d: 3 }], b: 1 })
    )
  })

  it('preserves array order and primitives', () => {
    expect(stableStringify([1, 'two', null, true])).toBe('[1,"two",null,true]')
  })
})

describe('hashArenaState', () => {
  it('hashes structurally-equal states identically', () => {
    const state = makeState()
    expect(hashArenaState(state)).toBe(hashArenaState(JSON.parse(JSON.stringify(state))))
  })

  it('changes when any field changes', () => {
    const state = makeState()
    const nudged = {
      ...state,
      bots: [{ ...state.bots[0], x: state.bots[0].x + 0.0001 }, state.bots[1]],
    }
    expect(hashArenaState(nudged)).not.toBe(hashArenaState(state))
  })
})
