// Tank-model motion: heading + signed accel-limited throttle, independent turret, bounded walls.
// Pure — returns the moved fields plus wall-contact info; the caller merges and books damage.

import type { BotState } from '../types'
import type { SanitizedIntents } from '../intents'
import { ARENA_RULES } from '../../data'
import { detCos, detSin, normalizeAngle } from '../math/det-trig'
import { clamp } from '../math/vec'

export type MovementResult = {
  x: number
  y: number
  heading: number
  gunHeading: number
  speed: number
  wallHit: boolean
  wallDamage: number
  dashTriggered: boolean // caller books the cooldown + energy cost + event
}

export function stepMovement(bot: BotState, intents: SanitizedIntents, dt: number): MovementResult {
  const rules = ARENA_RULES
  const heading = normalizeAngle(bot.heading + intents.turn * rules.bodyTurnRate * dt)
  const gunHeading = normalizeAngle(bot.gunHeading + intents.gunTurn * rules.gunTurnRate * dt)

  // Accel-limited approach to the throttle's target speed; reverse is slower.
  const targetSpeed =
    intents.throttle >= 0
      ? intents.throttle * rules.maxSpeed
      : intents.throttle * rules.maxSpeed * rules.reverseSpeedFraction
  const maxDelta = rules.acceleration * dt
  let speed = bot.speed + clamp(targetSpeed - bot.speed, -maxDelta, maxDelta)

  // Dash overrides the accel limit for one tick: speed snaps forward and then coasts back down
  // through the normal accel limit on the ticks that follow.
  const dashTriggered = intents.dash === 1 && bot.dashCooldown === 0 && bot.energy > rules.dashCost
  if (dashTriggered) speed = rules.dashSpeed

  let x = bot.x + detCos(heading) * speed * dt
  let y = bot.y + detSin(heading) * speed * dt

  // Bounded walls: clamp, stop, damage scaled by impact speed.
  const r = rules.botRadius
  let wallHit = false
  if (x < r || x > rules.arenaWidth - r) {
    x = clamp(x, r, rules.arenaWidth - r)
    wallHit = true
  }
  if (y < r || y > rules.arenaHeight - r) {
    y = clamp(y, r, rules.arenaHeight - r)
    wallHit = true
  }
  let wallDamage = 0
  if (wallHit) {
    wallDamage = rules.wallDamageMax * clamp(Math.abs(speed) / rules.maxSpeed, 0, 1)
    speed = 0
  }

  return { x, y, heading, gunHeading, speed, wallHit, wallDamage, dashTriggered }
}
