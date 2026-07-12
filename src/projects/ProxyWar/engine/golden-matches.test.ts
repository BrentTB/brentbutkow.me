// Golden replay regression suite. The pinned hashes fingerprint the sim's exact behavior for
// fixed keys — ANY intentional sim change re-pins them AND bumps ARENA_VERSION in data.ts in the
// same commit (the null-space-change discipline). An unintentional diff here is a broken replay.
// The same retained matches also feed the invariant sweep and the JSON round-trip check.

import { describe, it, expect } from 'vitest'
import { ARENA_RULES } from '../data'
import { simulateMatch } from './match'
import { hashArenaState, type RecordedMatch } from './replay/recording'
import { makeReplayKey } from './replay/replay-key'
import { ArenaEventType, MatchOutcome } from './types'
import { HOUSE_BOTS } from '../bots/house'
import { brawler } from '../bots/house/brawler'
import { orbiter } from '../bots/house/orbiter'
import { juggernaut } from '../bots/house/juggernaut'
import { sapper } from '../bots/house/sapper'
import { longshot } from '../bots/house/longshot'
import { matador } from '../bots/house/matador'
import { sittingDuck } from '../bots/house/sitting-duck'
import type { HouseBot } from '../bots/bot-controller'

// Pinned pairings touch every fighter and every mechanic (dash-ram, mines, heavy shots, dodging).
const PAIRINGS: [HouseBot, HouseBot][] = [
  [brawler, orbiter],
  [juggernaut, sapper],
  [longshot, matador],
  [sapper, longshot],
  [brawler, sittingDuck],
]
const SEEDS = [482913, 7]

function runPairing(a: HouseBot, b: HouseBot, seed: number): RecordedMatch {
  return simulateMatch(makeReplayKey(seed, a.id, b.id), [a, b])
}

/** Compact fingerprint: outcome + winner + duration + a hash every 100 ticks. */
function fingerprint(match: RecordedMatch): string {
  const hashes: string[] = []
  for (let tick = 0; tick < match.states.length; tick += 100) {
    hashes.push(hashArenaState(match.states[tick]))
  }
  hashes.push(hashArenaState(match.states[match.states.length - 1]))
  return `${match.outcome} winner=${match.winnerId} ticks=${match.states.length - 1} ${hashes.join(' ')}`
}

function walkForNonFinite(value: unknown, path: string, bad: string[]): void {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) bad.push(`${path}=${value}`)
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => walkForNonFinite(v, `${path}[${i}]`, bad))
  } else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) walkForNonFinite(v, `${path}.${k}`, bad)
  }
}

describe('golden matches', () => {
  const matches = PAIRINGS.flatMap((pair) =>
    SEEDS.map((seed) => ({ pair, seed, match: runPairing(pair[0], pair[1], seed) }))
  )

  it('brawler vs orbiter matches the pinned fingerprints', () => {
    expect(fingerprint(matches[0].match)).toMatchInlineSnapshot(
      `"destruction winner=0 ticks=556 fc079422 fe4ced86 92e8f328 009fa2e6 d5f79e8b 8ec0f370 76b24948"`
    )
    expect(fingerprint(matches[1].match)).toMatchInlineSnapshot(
      `"destruction winner=1 ticks=509 1cdaec8f 28b928da 158c8102 c7395565 37add303 9275744d ff136ac5"`
    )
  })

  it('juggernaut vs sapper matches the pinned fingerprints', () => {
    expect(fingerprint(matches[2].match)).toMatchInlineSnapshot(
      `"destruction winner=0 ticks=564 fc079422 16cd4700 5dc0187b 7290e957 50f52ed2 88b612a5 93a4224c"`
    )
    expect(fingerprint(matches[3].match)).toMatchInlineSnapshot(
      `"destruction winner=1 ticks=657 1cdaec8f ebc70449 d13f7cb2 5199a016 a334405e c20ac6e1 ec0b936b 246cb91c"`
    )
  })

  it('longshot vs matador matches the pinned fingerprints', () => {
    expect(fingerprint(matches[4].match)).toMatchInlineSnapshot(
      `"destruction winner=0 ticks=674 fc079422 0e561c5e d754d104 61e76f48 30569e56 19f0560c 2737d182 c07a8903"`
    )
    expect(fingerprint(matches[5].match)).toMatchInlineSnapshot(
      `"destruction winner=1 ticks=1010 1cdaec8f 4b3a869b 3a458956 971fdab8 209c232f 695f07a8 c6572895 9bb11047 7b35eff0 866043b0 3fb368ac 9f36fb0a"`
    )
  })

  it('sapper vs longshot matches the pinned fingerprints', () => {
    expect(fingerprint(matches[6].match)).toMatchInlineSnapshot(
      `"destruction winner=0 ticks=511 fc079422 ca47a631 dad7f51b f4f7583d 44662787 2ac4e7fb 5efdb2d5"`
    )
    expect(fingerprint(matches[7].match)).toMatchInlineSnapshot(
      `"destruction winner=0 ticks=477 1cdaec8f cf0e97df f597b2b8 cddd1431 7d8a03d2 4aa47430"`
    )
  })

  it('brawler vs sitting duck matches the pinned fingerprints', () => {
    expect(fingerprint(matches[8].match)).toMatchInlineSnapshot(
      `"destruction winner=0 ticks=225 fc079422 13465e4f 7bba8d9f 79423b72"`
    )
    expect(fingerprint(matches[9].match)).toMatchInlineSnapshot(
      `"destruction winner=0 ticks=248 1cdaec8f 7e5a9498 6146d8cc c83c94fd"`
    )
  })

  it('invariant sweep: finite state, bots + mines in bounds, timers ≥ 0, energy books balance', () => {
    for (const { pair, seed, match } of matches) {
      const label = `${pair[0].id} vs ${pair[1].id} seed=${seed}`
      for (let tick = 1; tick < match.states.length; tick++) {
        const prev = match.states[tick - 1]
        const state = match.states[tick]

        const bad: string[] = []
        walkForNonFinite(state, 'state', bad)
        expect(bad, `${label} tick=${tick} non-finite`).toEqual([])

        for (const mine of state.mines) {
          expect(mine.armTicksLeft, `${label} tick=${tick} mine arm`).toBeGreaterThanOrEqual(0)
          expect(mine.x).toBeGreaterThanOrEqual(ARENA_RULES.botRadius)
          expect(mine.x).toBeLessThanOrEqual(ARENA_RULES.arenaWidth - ARENA_RULES.botRadius)
          expect(mine.y).toBeGreaterThanOrEqual(ARENA_RULES.botRadius)
          expect(mine.y).toBeLessThanOrEqual(ARENA_RULES.arenaHeight - ARENA_RULES.botRadius)
        }
        for (const id of [0, 1]) {
          const owned = state.mines.filter((m) => m.ownerId === id).length
          expect(owned, `${label} tick=${tick} mine cap`).toBeLessThanOrEqual(ARENA_RULES.maxMines)
        }

        for (const bot of state.bots) {
          expect(bot.gunHeat, `${label} tick=${tick} bot=${bot.id}`).toBeGreaterThanOrEqual(0)
          expect(bot.dashCooldown).toBeGreaterThanOrEqual(0)
          expect(bot.mineCooldown).toBeGreaterThanOrEqual(0)
          expect(bot.x).toBeGreaterThanOrEqual(ARENA_RULES.botRadius)
          expect(bot.x).toBeLessThanOrEqual(ARENA_RULES.arenaWidth - ARENA_RULES.botRadius)
          expect(bot.y).toBeGreaterThanOrEqual(ARENA_RULES.botRadius)
          expect(bot.y).toBeLessThanOrEqual(ARENA_RULES.arenaHeight - ARENA_RULES.botRadius)

          // Every energy change is booked: ΔE per tick === Σ event.energyDelta for that bot.
          const booked = state.events
            .filter((e) => e.botId === bot.id)
            .reduce((sum, e) => sum + e.energyDelta, 0)
          const delta = bot.energy - prev.bots[bot.id].energy
          expect(
            Math.abs(delta - booked),
            `${label} tick=${tick} bot=${bot.id} ledger`
          ).toBeLessThan(1e-9)
        }
      }
    }
  })

  it('states JSON round-trip losslessly and match a fresh re-sim at the same tick', () => {
    // Use the mine-bearing pairing so MineState is covered by the round-trip guard.
    const { pair, seed, match } = matches[2]
    const resim = runPairing(pair[0], pair[1], seed)
    for (const tick of [1, Math.floor(match.states.length / 2), match.states.length - 1]) {
      const original = match.states[tick]
      const roundTripped = JSON.parse(JSON.stringify(original))
      expect(roundTripped).toEqual(original)
      expect(hashArenaState(roundTripped)).toBe(hashArenaState(original))
      expect(hashArenaState(resim.states[tick])).toBe(hashArenaState(original))
    }
  })

  it('every pairing produces death events before a destruction outcome', () => {
    for (const { match, pair, seed } of matches) {
      if (match.outcome !== MatchOutcome.destruction) continue
      const deaths = match.states.flatMap((s) =>
        s.events.filter((e) => e.type === ArenaEventType.death)
      )
      expect(deaths.length, `${pair[0].id} vs ${pair[1].id} seed=${seed}`).toBeGreaterThan(0)
    }
  })
})

describe('roster health', () => {
  const fighters = HOUSE_BOTS.filter((b) => b.id !== sittingDuck.id)

  it('every fighter runs a full, finite, terminating match against every opponent', () => {
    for (const a of fighters) {
      for (const b of HOUSE_BOTS) {
        if (a.id === b.id) continue
        const match = simulateMatch(makeReplayKey(99, a.id, b.id), [a, b])
        const final = match.states[match.states.length - 1]
        expect(final.tick, `${a.id} vs ${b.id} terminates`).toBeLessThanOrEqual(
          ARENA_RULES.matchTicks
        )
        expect(final.outcome, `${a.id} vs ${b.id} resolves`).toBeTruthy()
        const bad: string[] = []
        walkForNonFinite(final, 'final', bad)
        expect(bad, `${a.id} vs ${b.id} finite`).toEqual([])
      }
    }
  })
})
