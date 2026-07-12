import { describe, it, expect } from 'vitest'
import { stepMines } from './mines'
import { ARENA_RULES } from '../../data'
import { ArenaEventType, type ArenaEvent, type Mine } from '../types'
import { NEUTRAL_INTENTS, type SanitizedIntents } from '../intents'
import { makeBot } from '../test-fixtures'

function run(
  bots: ReturnType<typeof makeBot>[],
  mines: Mine[] = [],
  intentsByBot: Partial<SanitizedIntents>[] = [],
  nextMineId = 0
) {
  const events: ArenaEvent[] = []
  const intents = bots.map((_, i) => ({ ...NEUTRAL_INTENTS, ...intentsByBot[i] }))
  const result = stepMines(bots, mines, intents, nextMineId, events)
  return { bots, events, ...result }
}

function armedMine(overrides: Partial<Mine> & { id: number; ownerId: number }): Mine {
  return { x: 400, y: 300, armTicksLeft: 0, ...overrides }
}

describe('dropping', () => {
  it('spawns a mine at the rear, charges the cost, and books the event', () => {
    const bot = makeBot({ id: 0, x: 400, y: 300, heading: 0 }) // facing +x → rear is -x
    const { mines, events, nextMineId } = run(
      [bot, makeBot({ id: 1, x: 100 })],
      [],
      [{ dropMine: 1 }]
    )
    expect(mines).toHaveLength(1)
    expect(mines[0].x).toBeLessThan(400) // behind the bot
    expect(mines[0].armTicksLeft).toBe(ARENA_RULES.mineArmTicks)
    expect(bot.energy).toBe(ARENA_RULES.startEnergy - ARENA_RULES.mineCost)
    expect(nextMineId).toBe(1)
    expect(events).toContainEqual(
      expect.objectContaining({ type: ArenaEventType.mineDrop, botId: 0 })
    )
  })

  it('refuses to drop past the cap, on cooldown, or without energy — no cost, no mine', () => {
    const owner = 0
    const capped = Array.from({ length: ARENA_RULES.maxMines }, (_, i) =>
      armedMine({ id: i, ownerId: owner })
    )
    const atCap = run([makeBot({ id: 0 }), makeBot({ id: 1, x: 100 })], capped, [{ dropMine: 1 }])
    expect(atCap.mines.filter((m) => m.ownerId === owner)).toHaveLength(ARENA_RULES.maxMines)
    expect(atCap.bots[0].energy).toBe(ARENA_RULES.startEnergy)

    const onCooldown = run(
      [makeBot({ id: 0, mineCooldown: 5 }), makeBot({ id: 1, x: 100 })],
      [],
      [{ dropMine: 1 }]
    )
    expect(onCooldown.mines).toHaveLength(0)

    const broke = run(
      [makeBot({ id: 0, energy: ARENA_RULES.mineCost }), makeBot({ id: 1, x: 100 })],
      [],
      [{ dropMine: 1 }]
    )
    expect(broke.mines).toHaveLength(0)
    expect(broke.bots[0].energy).toBe(ARENA_RULES.mineCost)
  })
})

describe('triggering', () => {
  it('detonates on an enemy in range: damages, shoves, zeroes speed, no owner regain', () => {
    const owner = makeBot({ id: 0, x: 100, y: 300, energy: 50 })
    const enemy = makeBot({ id: 1, x: 405, y: 300, speed: ARENA_RULES.maxSpeed })
    const mine = armedMine({ id: 0, ownerId: 0, x: 400, y: 300 })
    const { bots, mines, events } = run([owner, enemy], [mine])
    expect(mines).toHaveLength(0) // consumed
    expect(bots[1].energy).toBe(ARENA_RULES.startEnergy - ARENA_RULES.mineDamage)
    expect(bots[1].tookDamage).toBe(ARENA_RULES.mineDamage)
    expect(bots[1].speed).toBe(0) // stunned
    expect(bots[1].x).toBeGreaterThan(405) // shoved away from the blast (+x)
    expect(bots[0].energy).toBe(50) // owner gains nothing
    expect(events).toContainEqual(
      expect.objectContaining({ type: ArenaEventType.mineExplode, botId: 1, otherId: 0 })
    )
  })

  it('never triggers on its own owner', () => {
    const owner = makeBot({ id: 0, x: 400, y: 300 })
    const mine = armedMine({ id: 0, ownerId: 0, x: 400, y: 300 })
    const { mines, bots } = run([owner, makeBot({ id: 1, x: 100 })], [mine])
    expect(mines).toHaveLength(1)
    expect(bots[0].energy).toBe(ARENA_RULES.startEnergy)
  })

  it('stays inert while arming even with an enemy on top of it', () => {
    const enemy = makeBot({ id: 1, x: 400, y: 300 })
    const mine = armedMine({ id: 0, ownerId: 0, x: 400, y: 300, armTicksLeft: 10 })
    const { mines, bots } = run([makeBot({ id: 0, x: 100 }), enemy], [mine])
    expect(mines).toHaveLength(1)
    expect(mines[0].armTicksLeft).toBe(9) // ticked down, not triggered
    expect(bots[1].energy).toBe(ARENA_RULES.startEnergy)
  })
})
