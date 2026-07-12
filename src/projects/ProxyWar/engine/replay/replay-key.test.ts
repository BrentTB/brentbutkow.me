import { describe, it, expect } from 'vitest'
import { makeReplayKey, normalizeSeed } from './replay-key'
import { ARENA_VERSION } from '../../data'

describe('normalizeSeed', () => {
  it('coerces anything numeric into a uint32', () => {
    expect(normalizeSeed(NaN)).toBe(0)
    expect(normalizeSeed(Infinity)).toBe(0)
    expect(normalizeSeed(-1)).toBe(0xffffffff)
    expect(normalizeSeed(1.9)).toBe(1)
    expect(normalizeSeed(2 ** 32 + 5)).toBe(5)
    expect(normalizeSeed(42)).toBe(42)
  })
})

describe('makeReplayKey', () => {
  it('stamps the current arena version and the normalized seed', () => {
    const key = makeReplayKey(-1, 'brawler', 'orbiter')
    expect(key).toEqual({
      arenaVersion: ARENA_VERSION,
      seed: 0xffffffff,
      botA: 'brawler',
      botB: 'orbiter',
    })
  })
})
