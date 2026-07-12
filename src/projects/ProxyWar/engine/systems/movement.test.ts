import { describe, it, expect } from 'vitest'
import { stepMovement } from './movement'
import { ARENA_RULES } from '../../data'
import { NEUTRAL_INTENTS, type SanitizedIntents } from '../intents'
import { makeBot } from '../test-fixtures'

const DT = 1 / ARENA_RULES.tickRate

function intentsWith(overrides: Partial<SanitizedIntents>): SanitizedIntents {
  return { ...NEUTRAL_INTENTS, ...overrides }
}

describe('stepMovement', () => {
  it('accelerates toward the throttle target, limited by acceleration', () => {
    const bot = makeBot({ id: 0 })
    const moved = stepMovement(bot, intentsWith({ throttle: 1 }), DT)
    expect(moved.speed).toBeCloseTo(ARENA_RULES.acceleration * DT, 10)
  })

  it('caps forward speed at maxSpeed and reverse at the reverse fraction', () => {
    let forward = makeBot({ id: 0 })
    let reverse = makeBot({ id: 1 })
    for (let i = 0; i < 120; i++) {
      forward = { ...forward, ...stepMovement(forward, intentsWith({ throttle: 1 }), DT) }
      reverse = { ...reverse, ...stepMovement(reverse, intentsWith({ throttle: -1 }), DT) }
    }
    expect(forward.speed).toBeCloseTo(ARENA_RULES.maxSpeed, 6)
    expect(reverse.speed).toBeCloseTo(-ARENA_RULES.maxSpeed * ARENA_RULES.reverseSpeedFraction, 6)
  })

  it('turns body and gun at their own rates', () => {
    const bot = makeBot({ id: 0 })
    const moved = stepMovement(bot, intentsWith({ turn: 1, gunTurn: -1 }), DT)
    expect(moved.heading).toBeCloseTo(ARENA_RULES.bodyTurnRate * DT, 10)
    expect(moved.gunHeading).toBeCloseTo(-ARENA_RULES.gunTurnRate * DT, 10)
  })

  it('stops at walls with speed-scaled damage', () => {
    const bot = makeBot({
      id: 0,
      x: ARENA_RULES.arenaWidth - ARENA_RULES.botRadius - 1,
      speed: ARENA_RULES.maxSpeed,
    })
    const moved = stepMovement(bot, intentsWith({ throttle: 1 }), DT)
    expect(moved.x).toBe(ARENA_RULES.arenaWidth - ARENA_RULES.botRadius)
    expect(moved.wallHit).toBe(true)
    expect(moved.speed).toBe(0)
    expect(moved.wallDamage).toBeCloseTo(ARENA_RULES.wallDamageMax, 6)
  })

  it('does not report a wall hit in open space', () => {
    const moved = stepMovement(makeBot({ id: 0 }), intentsWith({ throttle: 1 }), DT)
    expect(moved.wallHit).toBe(false)
    expect(moved.wallDamage).toBe(0)
  })

  describe('dash', () => {
    it('snaps speed to dashSpeed and flags the trigger when ready', () => {
      const bot = makeBot({ id: 0, dashCooldown: 0 })
      const moved = stepMovement(bot, intentsWith({ dash: 1 }), DT)
      expect(moved.dashTriggered).toBe(true)
      expect(moved.speed).toBe(ARENA_RULES.dashSpeed)
    })

    it('refuses to dash on cooldown or without the energy to pay for it', () => {
      const onCooldown = stepMovement(
        makeBot({ id: 0, dashCooldown: 5 }),
        intentsWith({ dash: 1 }),
        DT
      )
      expect(onCooldown.dashTriggered).toBe(false)
      expect(onCooldown.speed).not.toBe(ARENA_RULES.dashSpeed)

      const broke = stepMovement(
        makeBot({ id: 0, energy: ARENA_RULES.dashCost }),
        intentsWith({ dash: 1 }),
        DT
      )
      expect(broke.dashTriggered).toBe(false)
    })

    it('does not dash without the intent', () => {
      const moved = stepMovement(makeBot({ id: 0 }), intentsWith({ throttle: 1 }), DT)
      expect(moved.dashTriggered).toBe(false)
    })
  })
})
