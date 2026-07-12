// Mines: the Sapper's loadout. Dropping costs energy and seeds the retreat line; a mine arms
// after a delay, then proximity-triggers on ENEMIES ONLY (inert to its owner), dealing damage
// and shoving the victim. No on-hit regain — mines buy territory, not energy. They never appear
// in any bot's contact list, so the enemy has to infer the field from where you keep lingering.

import { ArenaEventType, type ArenaEvent, type BotState, type Mine } from '../types'
import type { SanitizedIntents } from '../intents'
import { ARENA_RULES } from '../../data'
import { detCos, detSin } from '../math/det-trig'
import { clamp, dist } from '../math/vec'

export type MineResult = { mines: Mine[]; nextMineId: number }

export function stepMines(
  bots: BotState[],
  prevMines: Mine[],
  intents: SanitizedIntents[],
  nextMineId: number,
  events: ArenaEvent[]
): MineResult {
  const rules = ARENA_RULES

  for (const bot of bots) {
    if (bot.alive) bot.mineCooldown = Math.max(0, bot.mineCooldown - 1)
  }

  // Age existing mines; drop any that trigger this tick into `mines`, others survive.
  const mines: Mine[] = []
  for (const mine of prevMines) {
    const armTicksLeft = Math.max(0, mine.armTicksLeft - 1)

    let victim: BotState | null = null
    if (armTicksLeft === 0) {
      for (const bot of bots) {
        if (!bot.alive || bot.id === mine.ownerId) continue
        if (dist(mine.x, mine.y, bot.x, bot.y) < rules.mineTriggerRadius + rules.botRadius) {
          victim = bot
          break
        }
      }
    }

    if (!victim) {
      mines.push({ ...mine, armTicksLeft })
      continue
    }

    victim.energy -= rules.mineDamage
    victim.tookDamage += rules.mineDamage
    // Positional shove away from the blast, momentum killed — a stun, not a launch (the tank
    // model has no free velocity vector, so knockback is a displacement).
    const d = dist(mine.x, mine.y, victim.x, victim.y)
    const ux = d === 0 ? 1 : (victim.x - mine.x) / d
    const uy = d === 0 ? 0 : (victim.y - mine.y) / d
    victim.x = clamp(
      victim.x + ux * rules.mineKnockbackDist,
      rules.botRadius,
      rules.arenaWidth - rules.botRadius
    )
    victim.y = clamp(
      victim.y + uy * rules.mineKnockbackDist,
      rules.botRadius,
      rules.arenaHeight - rules.botRadius
    )
    victim.speed = 0
    events.push({
      type: ArenaEventType.mineExplode,
      botId: victim.id,
      energyDelta: -rules.mineDamage,
      x: mine.x,
      y: mine.y,
      otherId: mine.ownerId,
    })
  }

  // Drops: at the bot's rear, gated by loadout (sanitizer), cooldown, cap, and energy.
  for (const bot of bots) {
    if (!bot.alive || intents[bot.id].dropMine !== 1) continue
    if (bot.mineCooldown > 0 || bot.energy <= rules.mineCost) continue
    const owned = mines.reduce((n, m) => (m.ownerId === bot.id ? n + 1 : n), 0)
    if (owned >= rules.maxMines) continue // at cap → no drop, no cost

    const behind = rules.botRadius + 4
    bot.energy -= rules.mineCost
    bot.mineCooldown = rules.mineCooldownTicks
    const x = clamp(
      bot.x - detCos(bot.heading) * behind,
      rules.botRadius,
      rules.arenaWidth - rules.botRadius
    )
    const y = clamp(
      bot.y - detSin(bot.heading) * behind,
      rules.botRadius,
      rules.arenaHeight - rules.botRadius
    )
    mines.push({ id: nextMineId++, ownerId: bot.id, x, y, armTicksLeft: rules.mineArmTicks })
    events.push({
      type: ArenaEventType.mineDrop,
      botId: bot.id,
      energyDelta: -rules.mineCost,
      x,
      y,
    })
  }

  return { mines, nextMineId }
}
