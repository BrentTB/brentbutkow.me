import { describe, it, expect } from 'vitest'
import { sittingDuck } from './sitting-duck'
import { simulateMatch } from '../../engine/match'
import { makeReplayKey } from '../../engine/replay/replay-key'
import { MatchOutcome } from '../../engine/types'

describe('sitting duck', () => {
  it('never moves and a duck mirror ends as a sudden-death draw', () => {
    const match = simulateMatch(makeReplayKey(11, sittingDuck.id, sittingDuck.id), [
      sittingDuck,
      sittingDuck,
    ])
    const first = match.states[0]
    const last = match.states[match.states.length - 1]
    for (const id of [0, 1]) {
      expect(last.bots[id].x).toBe(first.bots[id].x)
      expect(last.bots[id].y).toBe(first.bots[id].y)
    }
    expect(match.outcome).toBe(MatchOutcome.draw)
    expect(match.winnerId).toBeNull()
  })
})
