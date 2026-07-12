import { describe, it, expect } from 'vitest'
import { ORBIT_DISTANCE, orbiter } from './orbiter'
import { sittingDuck } from './sitting-duck'
import { ARENA_RULES } from '../../data'
import { simulateMatch } from '../../engine/match'
import { dist } from '../../engine/math/vec'
import { makeReplayKey } from '../../engine/replay/replay-key'

describe('orbiter', () => {
  it('settles into its distance band and holds it', () => {
    for (const seed of [1, 2, 3]) {
      const match = simulateMatch(makeReplayKey(seed, orbiter.id, sittingDuck.id), [
        orbiter,
        sittingDuck,
      ])
      // Sample once the approach is over until the duck dies or 20 s in.
      const from = 8 * ARENA_RULES.tickRate
      const to = Math.min(20 * ARENA_RULES.tickRate, match.states.length - 1)
      expect(to).toBeGreaterThan(from)
      let sum = 0
      for (let tick = from; tick <= to; tick++) {
        const [a, b] = match.states[tick].bots
        sum += dist(a.x, a.y, b.x, b.y)
      }
      const mean = sum / (to - from + 1)
      expect(mean).toBeGreaterThan(ORBIT_DISTANCE * 0.5)
      expect(mean).toBeLessThan(ORBIT_DISTANCE * 1.6)
    }
  })

  it('keeps moving instead of parking', () => {
    const match = simulateMatch(makeReplayKey(2, orbiter.id, sittingDuck.id), [
      orbiter,
      sittingDuck,
    ])
    const mid = Math.floor(match.states.length / 2)
    expect(Math.abs(match.states[mid].bots[0].speed)).toBeGreaterThan(ARENA_RULES.maxSpeed * 0.3)
  })
})
