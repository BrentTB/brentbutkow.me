// Fire gating, heat, bullets, energy exchange, ram, sudden death. Operates on the draft bot
// objects updateArena is assembling — mutation here is contained inside that single tick update,
// so updateArena stays pure from the outside. Every energy change books an ArenaEvent; the
// accounting invariant test reconciles them per tick.

import { ArenaEventType, type ArenaEvent, type BotState, type Bullet } from '../types'
import type { SanitizedIntents } from '../intents'
import { ARENA_RULES } from '../../data'
import { detCos, detSin } from '../math/det-trig'
import { clamp, dist } from '../math/vec'

export type CombatResult = { bullets: Bullet[]; nextBulletId: number }

export function stepCombat(
  bots: BotState[],
  prevBullets: Bullet[],
  intents: SanitizedIntents[],
  nextBulletId: number,
  tick: number,
  dt: number,
  events: ArenaEvent[]
): CombatResult {
  const rules = ARENA_RULES

  for (const bot of bots) {
    if (!bot.alive) continue
    bot.gunHeat = Math.max(0, bot.gunHeat - dt)
    bot.ramCooldown = Math.max(0, bot.ramCooldown - 1)
  }

  // Bullets fly, then collide — new bullets spawned below start moving next tick.
  const bullets: Bullet[] = []
  for (const bullet of prevBullets) {
    const x = bullet.x + bullet.vx * dt
    const y = bullet.y + bullet.vy * dt
    if (x < 0 || x > rules.arenaWidth || y < 0 || y > rules.arenaHeight) continue

    let victim: BotState | null = null
    for (const bot of bots) {
      if (!bot.alive || bot.id === bullet.ownerId) continue
      if (dist(x, y, bot.x, bot.y) < rules.botRadius + rules.bulletRadius) {
        victim = bot
        break
      }
    }
    if (!victim) {
      bullets.push({ ...bullet, x, y })
      continue
    }

    const damage = rules.damagePerPower * bullet.power
    victim.energy -= damage
    victim.tookDamage += damage
    events.push({
      type: ArenaEventType.bulletHit,
      botId: victim.id,
      energyDelta: -damage,
      x,
      y,
      otherId: bullet.ownerId,
      power: bullet.power,
    })
    const shooter = bots[bullet.ownerId]
    if (shooter?.alive) {
      const regain = rules.onHitRegainPerPower * bullet.power
      shooter.energy += regain
      shooter.dealtDamage += damage
      events.push({
        type: ArenaEventType.regain,
        botId: shooter.id,
        energyDelta: regain,
        x: shooter.x,
        y: shooter.y,
        otherId: victim.id,
        power: bullet.power,
      })
    }
  }

  // Fire — persistent intent, so a held trigger fires every time the gun cools to exactly 0.
  for (const bot of bots) {
    if (!bot.alive) continue
    const power = intents[bot.id].fire
    if (power <= 0 || bot.gunHeat > 0 || bot.energy <= power) continue
    bot.energy -= power
    bot.gunHeat = rules.gunHeatBase + rules.gunHeatPerPower * power
    const speed = rules.bulletSpeedBase - rules.bulletSpeedPerPower * power
    const muzzle = rules.botRadius + rules.bulletRadius + 1
    const cos = detCos(bot.gunHeading)
    const sin = detSin(bot.gunHeading)
    bullets.push({
      id: nextBulletId++,
      ownerId: bot.id,
      x: bot.x + cos * muzzle,
      y: bot.y + sin * muzzle,
      vx: cos * speed,
      vy: sin * speed,
      power,
    })
    events.push({
      type: ArenaEventType.fire,
      botId: bot.id,
      energyDelta: -power,
      x: bot.x,
      y: bot.y,
      power,
    })
  }

  // Ram: separate the overlap, then damage scaled by closing speed along the collision normal.
  // The bot driving harder INTO the contact deals full damage and takes only a fraction back —
  // so charging is a build, and a stationary bot getting rammed loses the exchange.
  for (let i = 0; i < bots.length; i++) {
    for (let j = i + 1; j < bots.length; j++) {
      const a = bots[i]
      const b = bots[j]
      if (!a.alive || !b.alive) continue
      const d = dist(a.x, a.y, b.x, b.y)
      if (d >= rules.botRadius * 2) continue

      const overlap = rules.botRadius * 2 - d
      const ux = d === 0 ? 1 : (b.x - a.x) / d // normal, a → b
      const uy = d === 0 ? 0 : (b.y - a.y) / d
      a.x = clamp(a.x - (ux * overlap) / 2, rules.botRadius, rules.arenaWidth - rules.botRadius)
      a.y = clamp(a.y - (uy * overlap) / 2, rules.botRadius, rules.arenaHeight - rules.botRadius)
      b.x = clamp(b.x + (ux * overlap) / 2, rules.botRadius, rules.arenaWidth - rules.botRadius)
      b.y = clamp(b.y + (uy * overlap) / 2, rules.botRadius, rules.arenaHeight - rules.botRadius)

      if (a.ramCooldown === 0 && b.ramCooldown === 0) {
        // Each bot's speed component driving toward the other (negative = backing away).
        const aInto = detCos(a.heading) * a.speed * ux + detSin(a.heading) * a.speed * uy
        const bInto = -(detCos(b.heading) * b.speed * ux + detSin(b.heading) * b.speed * uy)
        const closing = Math.max(0, aInto + bInto)
        const scale = clamp(closing / rules.maxSpeed, 0, rules.ramSpeedCap)
        const full = rules.ramBaseDamage + rules.ramSpeedDamage * scale
        const reduced = full * rules.ramAttackerFraction
        // Both take full damage by default; only a bot driving strictly harder into the contact
        // (the attacker) takes the reduced share. A dead-even collision stays symmetric.
        const aDmg = aInto > bInto ? reduced : full
        const bDmg = bInto > aInto ? reduced : full

        const midX = (a.x + b.x) / 2
        const midY = (a.y + b.y) / 2
        for (const [bot, other, dmg] of [
          [a, b, aDmg],
          [b, a, bDmg],
        ] as const) {
          bot.energy -= dmg
          bot.tookDamage += dmg
          bot.ramCooldown = rules.ramCooldownTicks
          events.push({
            type: ArenaEventType.ram,
            botId: bot.id,
            energyDelta: -dmg,
            x: midX,
            y: midY,
            otherId: other.id,
          })
        }
      }
    }
  }

  // Sudden death: both bots decay at an accelerating rate — stalling is a losing strategy.
  const seconds = tick / rules.tickRate
  if (seconds >= rules.suddenDeathStartSeconds) {
    const decay =
      (rules.suddenDeathDecayBase +
        rules.suddenDeathDecayAccel * (seconds - rules.suddenDeathStartSeconds)) *
      dt
    for (const bot of bots) {
      if (!bot.alive) continue
      bot.energy -= decay
      events.push({
        type: ArenaEventType.suddenDeath,
        botId: bot.id,
        energyDelta: -decay,
        x: bot.x,
        y: bot.y,
      })
    }
  }

  return { bullets, nextBulletId }
}
