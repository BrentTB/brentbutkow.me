import { describe, it, expect } from 'vitest'
import { createMatchState, updateArena } from './arena'
import { ARENA_RULES } from '../data'
import { MatchOutcome } from './types'
import { NEUTRAL_INTENTS } from './intents'
import { makeReplayKey } from './replay/replay-key'
import { makeBot, makeState } from './test-fixtures'

const DT = 1 / ARENA_RULES.tickRate
const NEUTRAL = [NEUTRAL_INTENTS, NEUTRAL_INTENTS]

describe('createMatchState', () => {
  it('spawns both bots in bounds, in opposite thirds, at full energy', () => {
    const state = createMatchState(makeReplayKey(42, 'a', 'b'))
    for (const bot of state.bots) {
      expect(bot.x).toBeGreaterThanOrEqual(ARENA_RULES.botRadius)
      expect(bot.x).toBeLessThanOrEqual(ARENA_RULES.arenaWidth - ARENA_RULES.botRadius)
      expect(bot.y).toBeGreaterThanOrEqual(ARENA_RULES.botRadius)
      expect(bot.y).toBeLessThanOrEqual(ARENA_RULES.arenaHeight - ARENA_RULES.botRadius)
      expect(bot.energy).toBe(ARENA_RULES.startEnergy)
    }
    expect(state.bots[0].x).toBeLessThan(ARENA_RULES.arenaWidth / 3)
    expect(state.bots[1].x).toBeGreaterThan((ARENA_RULES.arenaWidth / 3) * 2)
  })

  it('is a pure function of the seed', () => {
    expect(createMatchState(makeReplayKey(7, 'a', 'b'))).toEqual(
      createMatchState(makeReplayKey(7, 'a', 'b'))
    )
    const other = createMatchState(makeReplayKey(8, 'a', 'b'))
    expect(other).not.toEqual(createMatchState(makeReplayKey(7, 'a', 'b')))
  })
})

describe('updateArena', () => {
  it('never mutates the input state', () => {
    const state = createMatchState(makeReplayKey(3, 'a', 'b'))
    const snapshot = JSON.parse(JSON.stringify(state))
    updateArena(state, NEUTRAL, DT)
    expect(state).toEqual(snapshot)
  })

  it('advances the tick and flags sudden death from the configured second', () => {
    const before = makeState({
      tick: ARENA_RULES.suddenDeathStartSeconds * ARENA_RULES.tickRate - 1,
    })
    expect(updateArena(before, NEUTRAL, DT).suddenDeath).toBe(false)
    const at = makeState({ tick: ARENA_RULES.suddenDeathStartSeconds * ARENA_RULES.tickRate })
    const next = updateArena(at, NEUTRAL, DT)
    expect(next.suddenDeath).toBe(true)
    expect(next.tick).toBe(at.tick + 1)
  })

  it('declares destruction when one bot is out of energy', () => {
    const state = makeState({
      bots: [makeBot({ id: 0 }), makeBot({ id: 1, x: 700, energy: 0 })],
    })
    const next = updateArena(state, NEUTRAL, DT)
    expect(next.bots[1].alive).toBe(false)
    expect(next.outcome).toBe(MatchOutcome.destruction)
    expect(next.winnerId).toBe(0)
  })

  it('declares a double KO when both die on the same tick', () => {
    const state = makeState({
      bots: [makeBot({ id: 0, energy: 0 }), makeBot({ id: 1, x: 700, energy: 0 })],
    })
    const next = updateArena(state, NEUTRAL, DT)
    expect(next.outcome).toBe(MatchOutcome.doubleKo)
    expect(next.winnerId).toBeNull()
  })

  it('resolves the match cap as a timeout win or a near-equal draw', () => {
    const finalTick = ARENA_RULES.matchTicks - 1
    const win = updateArena(
      makeState({
        tick: finalTick,
        bots: [makeBot({ id: 0, energy: 50 }), makeBot({ id: 1, x: 700, energy: 20 })],
      }),
      NEUTRAL,
      DT
    )
    expect(win.outcome).toBe(MatchOutcome.timeout)
    expect(win.winnerId).toBe(0)

    const draw = updateArena(
      makeState({
        tick: finalTick,
        bots: [
          makeBot({ id: 0, energy: 50 }),
          makeBot({ id: 1, x: 700, energy: 50 + ARENA_RULES.drawEnergyMargin }),
        ],
      }),
      NEUTRAL,
      DT
    )
    expect(draw.outcome).toBe(MatchOutcome.draw)
    expect(draw.winnerId).toBeNull()
  })

  it('resets the sensor deltas on think ticks and keeps them between thinks', () => {
    const damaged = makeBot({ id: 0, tookDamage: 5, hitWall: true })
    const onThink = updateArena(
      makeState({ tick: 0, bots: [damaged, makeBot({ id: 1, x: 700 })] }),
      NEUTRAL,
      DT
    )
    expect(onThink.bots[0].tookDamage).toBe(0)
    expect(onThink.bots[0].hitWall).toBe(false)

    const betweenThinks = updateArena(
      makeState({ tick: 1, bots: [damaged, makeBot({ id: 1, x: 700 })] }),
      NEUTRAL,
      DT
    )
    expect(betweenThinks.bots[0].tookDamage).toBe(5)
    expect(betweenThinks.bots[0].hitWall).toBe(true)
  })

  it('charges dash cost + cooldown on trigger and ticks the cooldown down otherwise', () => {
    const dashing = [{ ...NEUTRAL_INTENTS, dash: 1 as const }, NEUTRAL_INTENTS]
    const triggered = updateArena(
      makeState({ bots: [makeBot({ id: 0, dashCooldown: 0 }), makeBot({ id: 1, x: 700 })] }),
      dashing,
      DT
    )
    expect(triggered.bots[0].dashCooldown).toBe(ARENA_RULES.dashCooldownTicks)
    expect(triggered.bots[0].energy).toBe(ARENA_RULES.startEnergy - ARENA_RULES.dashCost)

    const cooling = updateArena(
      makeState({ bots: [makeBot({ id: 0, dashCooldown: 10 }), makeBot({ id: 1, x: 700 })] }),
      NEUTRAL,
      DT
    )
    expect(cooling.bots[0].dashCooldown).toBe(9)
  })

  it('wires mine drops into the state tree', () => {
    const dropping = [{ ...NEUTRAL_INTENTS, dropMine: 1 as const }, NEUTRAL_INTENTS]
    const next = updateArena(
      makeState({ bots: [makeBot({ id: 0, x: 400, y: 300 }), makeBot({ id: 1, x: 100, y: 300 })] }),
      dropping,
      DT
    )
    expect(next.mines).toHaveLength(1)
    expect(next.mines[0].ownerId).toBe(0)
    expect(next.nextMineId).toBe(1)
  })
})
