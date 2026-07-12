import { describe, it, expect } from 'vitest'
import { stepCombat } from './combat'
import { ARENA_RULES } from '../../data'
import { ArenaEventType, type ArenaEvent, type Bullet } from '../types'
import { NEUTRAL_INTENTS, type SanitizedIntents } from '../intents'
import { makeBot } from '../test-fixtures'

const DT = 1 / ARENA_RULES.tickRate

function run(
  bots: ReturnType<typeof makeBot>[],
  bullets: Bullet[] = [],
  intentsByBot: Partial<SanitizedIntents>[] = [],
  tick = 0
) {
  const events: ArenaEvent[] = []
  const intents = bots.map((_, i) => ({ ...NEUTRAL_INTENTS, ...intentsByBot[i] }))
  const result = stepCombat(bots, bullets, intents, 0, tick, DT, events)
  return { bots, events, ...result }
}

describe('fire gating', () => {
  it('fires at gunHeat 0: costs power, heats the gun, spawns the bullet by the speed formula', () => {
    const power = 2
    const { bots, events, bullets } = run(
      [makeBot({ id: 0 }), makeBot({ id: 1, x: 700 })],
      [],
      [{ fire: power }]
    )
    expect(bots[0].energy).toBe(ARENA_RULES.startEnergy - power)
    expect(bots[0].gunHeat).toBeCloseTo(
      ARENA_RULES.gunHeatBase + ARENA_RULES.gunHeatPerPower * power,
      10
    )
    expect(bullets).toHaveLength(1)
    const speed = Math.sqrt(bullets[0].vx ** 2 + bullets[0].vy ** 2)
    // det-trig direction vectors carry ~1e-7 relative error — magnitude is close, not exact.
    expect(speed).toBeCloseTo(
      ARENA_RULES.bulletSpeedBase - ARENA_RULES.bulletSpeedPerPower * power,
      3
    )
    expect(events).toContainEqual(
      expect.objectContaining({ type: ArenaEventType.fire, botId: 0, energyDelta: -power })
    )
  })

  it('holds while the gun is hot and when energy would not survive the cost', () => {
    const hot = run(
      [makeBot({ id: 0, gunHeat: 0.1 }), makeBot({ id: 1, x: 700 })],
      [],
      [{ fire: 1 }]
    )
    expect(hot.bullets).toHaveLength(0)

    const broke = run(
      [makeBot({ id: 0, energy: 1 }), makeBot({ id: 1, x: 700 })],
      [],
      [{ fire: 1 }]
    )
    expect(broke.bullets).toHaveLength(0)
    expect(broke.bots[0].energy).toBe(1)
  })
})

describe('bullet flight and hits', () => {
  const power = 2

  function incomingBullet(x: number, y: number): Bullet {
    return { id: 0, ownerId: 0, x, y, vx: 100, vy: 0, power }
  }

  it('damages the victim, rewards the shooter, and books both events', () => {
    const victim = makeBot({ id: 1, x: 400, y: 300 })
    const { bots, events, bullets } = run(
      [makeBot({ id: 0, x: 100, y: 300 }), victim],
      [incomingBullet(400 - ARENA_RULES.botRadius - 2, 300)]
    )
    const damage = ARENA_RULES.damagePerPower * power
    const regain = ARENA_RULES.onHitRegainPerPower * power
    expect(bullets).toHaveLength(0)
    expect(bots[1].energy).toBeCloseTo(ARENA_RULES.startEnergy - damage, 10)
    expect(bots[1].tookDamage).toBeCloseTo(damage, 10)
    expect(bots[0].energy).toBeCloseTo(ARENA_RULES.startEnergy + regain, 10)
    expect(bots[0].dealtDamage).toBeCloseTo(damage, 10)
    expect(events).toContainEqual(
      expect.objectContaining({ type: ArenaEventType.bulletHit, botId: 1, otherId: 0 })
    )
    expect(events).toContainEqual(
      expect.objectContaining({ type: ArenaEventType.regain, botId: 0, otherId: 1 })
    )
  })

  it('never hits its own shooter', () => {
    const shooter = makeBot({ id: 0, x: 400, y: 300 })
    const { bots, bullets } = run(
      [shooter, makeBot({ id: 1, x: 700, y: 300 })],
      [incomingBullet(400 - ARENA_RULES.botRadius - 1, 300)]
    )
    expect(bullets).toHaveLength(1)
    expect(bots[0].energy).toBe(ARENA_RULES.startEnergy)
  })

  it('culls bullets that leave the arena', () => {
    const { bullets } = run(
      [makeBot({ id: 0 }), makeBot({ id: 1, x: 700 })],
      [{ id: 0, ownerId: 0, x: ARENA_RULES.arenaWidth - 0.5, y: 300, vx: 400, vy: 0, power: 1 }]
    )
    expect(bullets).toHaveLength(0)
  })
})

describe('ram', () => {
  it('separates the pair and books two ram events, then cools down', () => {
    const a = makeBot({ id: 0, x: 400, y: 300 })
    const b = makeBot({ id: 1, x: 400 + ARENA_RULES.botRadius, y: 300 })
    const { bots, events } = run([a, b])
    expect(bots[0].energy).toBeLessThan(ARENA_RULES.startEnergy)
    expect(bots[1].energy).toBeLessThan(ARENA_RULES.startEnergy)
    const gap = Math.abs(bots[1].x - bots[0].x)
    expect(gap).toBeGreaterThanOrEqual(ARENA_RULES.botRadius * 2 - 1e-9)
    expect(events.filter((e) => e.type === ArenaEventType.ram)).toHaveLength(2)

    // Still overlapping next tick → separation yes, damage no (cooldown).
    const energyAfterFirst = bots[0].energy
    bots[1].x = bots[0].x + ARENA_RULES.botRadius
    const second = run(bots, [], [])
    expect(second.bots[0].energy).toBe(energyAfterFirst)
    expect(second.events.filter((e) => e.type === ArenaEventType.ram)).toHaveLength(0)
  })

  it('at a standstill deals only the base damage, symmetrically', () => {
    const a = makeBot({ id: 0, x: 400, y: 300, speed: 0 })
    const b = makeBot({ id: 1, x: 400 + ARENA_RULES.botRadius, y: 300, speed: 0 })
    const { bots } = run([a, b])
    expect(ARENA_RULES.startEnergy - bots[0].energy).toBeCloseTo(ARENA_RULES.ramBaseDamage, 6)
    expect(ARENA_RULES.startEnergy - bots[1].energy).toBeCloseTo(ARENA_RULES.ramBaseDamage, 6)
  })

  it('favours the faster bot: a charger deals full damage and takes only the fraction', () => {
    // a drives right (+x, heading 0) into a stationary b: a is the attacker.
    const a = makeBot({ id: 0, x: 400, y: 300, heading: 0, speed: ARENA_RULES.maxSpeed })
    const b = makeBot({ id: 1, x: 400 + ARENA_RULES.botRadius, y: 300, heading: 0, speed: 0 })
    const { bots } = run([a, b])
    const aLoss = ARENA_RULES.startEnergy - bots[0].energy
    const bLoss = ARENA_RULES.startEnergy - bots[1].energy
    expect(bLoss).toBeGreaterThan(aLoss) // victim loses more than the charger
    expect(aLoss).toBeCloseTo(bLoss * ARENA_RULES.ramAttackerFraction, 6)
  })
})

describe('sudden death', () => {
  it('decays both bots by the accelerating formula once the clock passes the start', () => {
    const tick = (ARENA_RULES.suddenDeathStartSeconds + 2) * ARENA_RULES.tickRate
    const { bots, events } = run([makeBot({ id: 0 }), makeBot({ id: 1, x: 700 })], [], [], tick)
    const expected = (ARENA_RULES.suddenDeathDecayBase + ARENA_RULES.suddenDeathDecayAccel * 2) * DT
    for (const bot of bots) {
      expect(bot.energy).toBeCloseTo(ARENA_RULES.startEnergy - expected, 10)
    }
    expect(events.filter((e) => e.type === ArenaEventType.suddenDeath)).toHaveLength(2)
  })

  it('does not decay before the start', () => {
    const tick = ARENA_RULES.suddenDeathStartSeconds * ARENA_RULES.tickRate - 1
    const { bots } = run([makeBot({ id: 0 }), makeBot({ id: 1, x: 700 })], [], [], tick)
    expect(bots[0].energy).toBe(ARENA_RULES.startEnergy)
  })
})
