import { describe, it, expect } from 'vitest'
import { matador } from './matador'
import { longshot } from './longshot'
import { sittingDuck } from './sitting-duck'
import { simulateMatch } from '../../engine/match'
import { makeReplayKey } from '../../engine/replay/replay-key'
import { ArenaEventType } from '../../engine/types'

describe('matador', () => {
  it('dash-jukes in response to an enemy that keeps firing', () => {
    const match = simulateMatch(makeReplayKey(1, matador.id, longshot.id), [matador, longshot])
    const jukes = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.dash && e.botId === 0)
    )
    expect(jukes.length).toBeGreaterThan(0)
  })

  it('never dashes when the enemy never fires (no energy drops to read)', () => {
    // Sitting Duck never fires, so there is no fire-tell to trigger a juke.
    const match = simulateMatch(makeReplayKey(2, matador.id, sittingDuck.id), [
      matador,
      sittingDuck,
    ])
    const jukes = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.dash && e.botId === 0)
    )
    expect(jukes).toHaveLength(0)
  })
})
