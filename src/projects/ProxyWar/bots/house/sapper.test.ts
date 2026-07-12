import { describe, it, expect } from 'vitest'
import { sapper } from './sapper'
import { juggernaut } from './juggernaut'
import { ARENA_RULES } from '../../data'
import { simulateMatch } from '../../engine/match'
import { makeReplayKey } from '../../engine/replay/replay-key'
import { ArenaEventType } from '../../engine/types'

describe('sapper', () => {
  it('lays mines and never exceeds the field cap', () => {
    const match = simulateMatch(makeReplayKey(1, sapper.id, juggernaut.id), [sapper, juggernaut])
    const drops = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.mineDrop && e.botId === 0)
    )
    expect(drops.length).toBeGreaterThan(0)
    for (const state of match.states) {
      const owned = state.mines.filter((m) => m.ownerId === 0).length
      expect(owned).toBeLessThanOrEqual(ARENA_RULES.maxMines)
    }
  })

  it('catches a chaser in the field it leaves behind', () => {
    // The Juggernaut rushes straight in — across a spread of seeds it eats mines the majority of
    // the time. Assert on the aggregate, not one seed, since any single match may dodge the field.
    const seeds = Array.from({ length: 30 }, (_, i) => i + 1)
    const caught = seeds.filter((seed) => {
      const match = simulateMatch(makeReplayKey(seed, sapper.id, juggernaut.id), [
        sapper,
        juggernaut,
      ])
      return match.states.some((s) =>
        s.events.some((e) => e.type === ArenaEventType.mineExplode && e.botId === 1)
      )
    })
    expect(caught.length).toBeGreaterThan(seeds.length * 0.4)
  })
})
