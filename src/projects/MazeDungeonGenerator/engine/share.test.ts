import { describe, it, expect } from 'vitest'
import { MazeAlgorithm, MazeSize, MazeView } from '../maze-dungeon.types'
import { DEFAULTS, SHARE_KEYS } from '../data'
import { MazeParams, decodeMazeParams, encodeMazeParams, newSeed } from './share'

const PARAMS: MazeParams = {
  algorithm: MazeAlgorithm.wilson,
  size: MazeSize.large,
  view: MazeView.race,
  seed: 0xdeadbeef,
}

describe('maze share params', () => {
  it('round-trips through a hash', () => {
    expect(decodeMazeParams(`#${encodeMazeParams(PARAMS)}`)).toEqual(PARAMS)
  })

  it('round-trips the smallest and largest seeds', () => {
    for (const seed of [0, 0xffffffff]) {
      expect(decodeMazeParams(encodeMazeParams({ ...PARAMS, seed }))?.seed).toBe(seed)
    }
  })

  it('needs a seed to describe a maze at all', () => {
    expect(decodeMazeParams('')).toBeNull()
    expect(decodeMazeParams(`#${SHARE_KEYS.algorithm}=prim`)).toBeNull()
  })

  it('refuses a seed that is not a 32-bit base-36 number', () => {
    for (const bad of ['', 'ABC', '-1', '1.5', 'zzzzzzz', '12345678', 'x y']) {
      expect(decodeMazeParams(`#${SHARE_KEYS.seed}=${encodeURIComponent(bad)}`)).toBeNull()
    }
  })

  it('falls back to defaults for unknown fields but keeps the seed', () => {
    const decoded = decodeMazeParams(
      `#${SHARE_KEYS.seed}=abc&${SHARE_KEYS.algorithm}=eller&${SHARE_KEYS.size}=huge&${SHARE_KEYS.view}=__proto__`
    )
    expect(decoded).toEqual({ ...DEFAULTS, seed: parseInt('abc', 36) })
  })

  it('rolls 32-bit seeds', () => {
    const seed = newSeed()
    expect(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff).toBe(true)
  })
})
