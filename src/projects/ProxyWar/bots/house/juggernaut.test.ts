import { describe, it, expect } from 'vitest'
import { juggernaut } from './juggernaut'
import { orbiter } from './orbiter'
import { sittingDuck } from './sitting-duck'
import { ARENA_RULES } from '../../data'
import { simulateMatch } from '../../engine/match'
import { makeReplayKey } from '../../engine/replay/replay-key'
import { ArenaEventType } from '../../engine/types'

describe('juggernaut', () => {
  it('dashes and breaks past top speed while charging a target', () => {
    const match = simulateMatch(makeReplayKey(1, juggernaut.id, orbiter.id), [juggernaut, orbiter])
    const dashes = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.dash && e.botId === 0)
    )
    expect(dashes.length).toBeGreaterThan(0)
    const peakSpeed = Math.max(...match.states.map((s) => Math.abs(s.bots[0].speed)))
    expect(peakSpeed).toBeGreaterThan(ARENA_RULES.maxSpeed)
  })

  it('lands ram damage on a target it can catch', () => {
    const match = simulateMatch(makeReplayKey(2, juggernaut.id, sittingDuck.id), [
      juggernaut,
      sittingDuck,
    ])
    const ramsOnEnemy = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.ram && e.botId === 1)
    )
    expect(ramsOnEnemy.length).toBeGreaterThan(0)
  })
})
