import { describe, it, expect } from 'vitest'
import { brawler } from './brawler'
import { sittingDuck } from './sitting-duck'
import { ARENA_RULES } from '../../data'
import { simulateMatch } from '../../engine/match'
import { dist } from '../../engine/math/vec'
import { makeReplayKey } from '../../engine/replay/replay-key'
import { MatchOutcome } from '../../engine/types'

function botDistance(match: ReturnType<typeof simulateMatch>, tick: number): number {
  const [a, b] = match.states[tick].bots
  return dist(a.x, a.y, b.x, b.y)
}

describe('brawler', () => {
  it('closes distance over the opening seconds', () => {
    for (const seed of [1, 2, 3]) {
      const match = simulateMatch(makeReplayKey(seed, brawler.id, sittingDuck.id), [
        brawler,
        sittingDuck,
      ])
      const fiveSeconds = Math.min(5 * ARENA_RULES.tickRate, match.states.length - 1)
      expect(botDistance(match, fiveSeconds)).toBeLessThan(botDistance(match, 0))
    }
  })

  it('destroys a stationary target well before the match cap', () => {
    const match = simulateMatch(makeReplayKey(4, brawler.id, sittingDuck.id), [
      brawler,
      sittingDuck,
    ])
    expect(match.outcome).toBe(MatchOutcome.destruction)
    expect(match.winnerId).toBe(0)
    expect(match.states.length - 1).toBeLessThan(ARENA_RULES.matchTicks / 2)
  })
})
