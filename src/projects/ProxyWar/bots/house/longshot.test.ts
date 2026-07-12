import { describe, it, expect } from 'vitest'
import { SNIPE_RANGE, longshot } from './longshot'
import { sittingDuck } from './sitting-duck'
import { ARENA_RULES } from '../../data'
import { simulateMatch } from '../../engine/match'
import { dist } from '../../engine/math/vec'
import { makeReplayKey } from '../../engine/replay/replay-key'
import { ArenaEventType } from '../../engine/types'

describe('longshot', () => {
  it('fires at maximum power', () => {
    const match = simulateMatch(makeReplayKey(1, longshot.id, sittingDuck.id), [
      longshot,
      sittingDuck,
    ])
    const heavyShots = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.fire && e.power === ARENA_RULES.maxFirePower)
    )
    expect(heavyShots.length).toBeGreaterThan(0)
  })

  it('backs off to hold its range against a non-dashing target', () => {
    // Against the inert duck it retreats to the sniping band and holds there. (A dashing Brawler
    // is a different story — that's the matchup Longshot is meant to lose, per the counter-wheel.)
    const match = simulateMatch(makeReplayKey(2, longshot.id, sittingDuck.id), [
      longshot,
      sittingDuck,
    ])
    const from = 5 * ARENA_RULES.tickRate
    const to = Math.min(18 * ARENA_RULES.tickRate, match.states.length - 1)
    let sum = 0
    for (let tick = from; tick <= to; tick++) {
      const [a, b] = match.states[tick].bots
      sum += dist(a.x, a.y, b.x, b.y)
    }
    expect(sum / (to - from + 1)).toBeGreaterThan(SNIPE_RANGE * 0.6)
  })
})
