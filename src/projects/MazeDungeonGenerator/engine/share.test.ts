import { describe, it, expect } from 'vitest'
import { DungeonAlgorithm, GridSize, MazeAlgorithm, MazeView, Mode } from '../maze-dungeon.types'
import { DEFAULTS, SHARE_KEYS } from '../data'
import { GeneratorParams, decodeParams, encodeParams, newSeed } from './share'

const PARAMS: GeneratorParams = {
  mode: Mode.dungeon,
  algorithm: MazeAlgorithm.wilson,
  dungeonAlgorithm: DungeonAlgorithm.caves,
  size: GridSize.large,
  view: MazeView.race,
  seed: 0xdeadbeef,
}

describe('share params', () => {
  it('round-trips through a hash', () => {
    expect(decodeParams(`#${encodeParams(PARAMS)}`)).toEqual(PARAMS)
  })

  it('round-trips the smallest and largest seeds', () => {
    for (const seed of [0, 0xffffffff]) {
      expect(decodeParams(encodeParams({ ...PARAMS, seed }))?.seed).toBe(seed)
    }
  })

  it('needs a seed to describe anything at all', () => {
    expect(decodeParams('')).toBeNull()
    expect(decodeParams(`#${SHARE_KEYS.algorithm}=prim`)).toBeNull()
  })

  it('refuses a seed that is not a 32-bit base-36 number', () => {
    for (const bad of ['', 'ABC', '-1', '1.5', 'zzzzzzz', '12345678', 'x y']) {
      expect(decodeParams(`#${SHARE_KEYS.seed}=${encodeURIComponent(bad)}`)).toBeNull()
    }
  })

  it('falls back to defaults for unknown fields but keeps the seed', () => {
    const decoded = decodeParams(
      `#${SHARE_KEYS.seed}=abc&${SHARE_KEYS.mode}=castle&${SHARE_KEYS.algorithm}=eller&` +
        `${SHARE_KEYS.dungeonAlgorithm}=lava&${SHARE_KEYS.size}=huge&${SHARE_KEYS.view}=__proto__`
    )
    expect(decoded).toEqual({ ...DEFAULTS, seed: parseInt('abc', 36) })
  })

  it('opens a maze link made before dungeons existed as that same maze', () => {
    const old = `#${SHARE_KEYS.algorithm}=prim&${SHARE_KEYS.size}=small&${SHARE_KEYS.view}=single&${SHARE_KEYS.seed}=k3x9`
    expect(decodeParams(old)).toEqual({
      ...DEFAULTS,
      mode: Mode.maze,
      algorithm: MazeAlgorithm.prim,
      size: GridSize.small,
      seed: parseInt('k3x9', 36),
    })
  })

  it('rolls 32-bit seeds', () => {
    const seed = newSeed()
    expect(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff).toBe(true)
  })
})
