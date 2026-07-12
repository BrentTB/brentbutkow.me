import { describe, it, expect } from 'vitest'
import { runBatch, simulateMatch } from './match'
import { ARENA_RULES } from '../data'
import { hashArenaState } from './replay/recording'
import { makeReplayKey } from './replay/replay-key'
import { Gadget, type BotController, type BotIntents, type HouseBot } from '../bots/bot-controller'
import { ArenaEventType } from './types'
import { brawler } from '../bots/house/brawler'
import { orbiter } from '../bots/house/orbiter'
import { sittingDuck } from '../bots/house/sitting-duck'

describe('simulateMatch — self-determinism', () => {
  it('the same key simulated twice yields identical per-tick hash sequences', () => {
    const key = makeReplayKey(482913, brawler.id, orbiter.id)
    const first = simulateMatch(key, [brawler, orbiter])
    const second = simulateMatch(key, [brawler, orbiter])
    expect(first.states.length).toBe(second.states.length)
    expect(first.states.map(hashArenaState)).toEqual(second.states.map(hashArenaState))
    expect(first.outcome).toBe(second.outcome)
    expect(first.winnerId).toBe(second.winnerId)
  })

  it('different seeds diverge', () => {
    const a = simulateMatch(makeReplayKey(1, brawler.id, orbiter.id), [brawler, orbiter])
    const b = simulateMatch(makeReplayKey(2, brawler.id, orbiter.id), [brawler, orbiter])
    expect(hashArenaState(a.states[0])).not.toBe(hashArenaState(b.states[0]))
  })

  it('retains every tick including the initial state, and ends with an outcome', () => {
    const match = simulateMatch(makeReplayKey(5, sittingDuck.id, sittingDuck.id), [
      sittingDuck,
      sittingDuck,
    ])
    const final = match.states[match.states.length - 1]
    expect(match.states[0].tick).toBe(0)
    expect(final.tick).toBe(match.states.length - 1)
    expect(final.outcome).toBe(match.outcome)
    expect(final.tick).toBeLessThanOrEqual(ARENA_RULES.matchTicks)
    // One intents snapshot per simulated tick — the debug panel indexes these by playback tick.
    expect(match.intents).toHaveLength(match.states.length - 1)
  })
})

// Wraps a bare think function in a HouseBot so the match driver can run it.
function scriptedBot(
  script: (thinkCount: number) => BotIntents,
  loadout?: HouseBot['loadout']
): { bot: HouseBot; counts: { thinks: number } } {
  const counts = { thinks: 0 }
  const create: () => BotController = () => ({
    init() {},
    think: () => script(counts.thinks++),
  })
  return { counts, bot: { id: 'scripted', name: 'Scripted', tagline: '', create, loadout } }
}

describe('think cadence and intent persistence', () => {
  it('bots think every thinkInterval ticks', () => {
    const scripted = scriptedBot(() => ({}))
    const match = simulateMatch(makeReplayKey(1, 'a', 'b'), [scripted.bot, sittingDuck])
    const ticks = match.states.length - 1
    expect(scripted.counts.thinks).toBe(Math.ceil(ticks / ARENA_RULES.thinkInterval))
  })

  it('intents persist between thinks, then are replaced by the next think', () => {
    // Turn hard on the first think only; the empty intents of think #2 must stop the turn.
    const scripted = scriptedBot((n) => (n === 0 ? { turn: 1 } : {}))
    const match = simulateMatch(makeReplayKey(1, 'a', 'b'), [scripted.bot, sittingDuck])
    const heading = (tick: number) => match.states[tick].bots[0].heading
    const perTick = ARENA_RULES.bodyTurnRate / ARENA_RULES.tickRate
    // Ticks 0 and 1 both apply the persistent turn intent — tick 1 is NOT a think tick.
    expect(heading(1) - heading(0)).toBeCloseTo(perTick, 10)
    expect(heading(2) - heading(1)).toBeCloseTo(perTick, 10)
    // From tick 2's think onward the intent is neutral.
    expect(heading(3) - heading(2)).toBeCloseTo(0, 10)
    expect(heading(4) - heading(3)).toBeCloseTo(0, 10)
  })
})

describe('loadout gating', () => {
  it('a bot without the dash loadout cannot dash even when it asks to every think', () => {
    const dashSpammer = scriptedBot(() => ({ dash: 1 }), { gadget: Gadget.none })
    const match = simulateMatch(makeReplayKey(3, 'a', 'b'), [dashSpammer.bot, sittingDuck])
    const dashes = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.dash)
    )
    expect(dashes).toHaveLength(0)
  })

  it('the same bot WITH the dash loadout does dash', () => {
    const dashSpammer = scriptedBot(() => ({ dash: 1 }), { gadget: Gadget.dash })
    const match = simulateMatch(makeReplayKey(3, 'a', 'b'), [dashSpammer.bot, sittingDuck])
    const dashes = match.states.flatMap((s) =>
      s.events.filter((e) => e.type === ArenaEventType.dash)
    )
    expect(dashes.length).toBeGreaterThan(0)
  })

  it('a mines-loadout bot drops mines; a none-loadout bot asking for them cannot', () => {
    const layer = scriptedBot(() => ({ dropMine: 1 }), { gadget: Gadget.mines })
    const withMines = simulateMatch(makeReplayKey(4, 'a', 'b'), [layer.bot, sittingDuck])
    expect(withMines.states.some((s) => s.mines.length > 0)).toBe(true)

    const denied = scriptedBot(() => ({ dropMine: 1 }), { gadget: Gadget.none })
    const noMines = simulateMatch(makeReplayKey(4, 'a', 'b'), [denied.bot, sittingDuck])
    expect(noMines.states.every((s) => s.mines.length === 0)).toBe(true)
  })
})

describe('runBatch', () => {
  it('returns one outcome entry per key without retaining states', () => {
    const keys = [1, 2, 3].map((seed) => makeReplayKey(seed, brawler.id, sittingDuck.id))
    const entries = runBatch(keys, [brawler, sittingDuck])
    expect(entries).toHaveLength(keys.length)
    for (const entry of entries) {
      expect(entry.ticks).toBeLessThanOrEqual(ARENA_RULES.matchTicks)
      expect(entry.finalEnergies).toHaveLength(2)
      expect(entry.outcome).toBeTruthy()
    }
  })
})
