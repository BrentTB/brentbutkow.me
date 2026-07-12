// Builds the SensorPacket a bot thinks against. Full contact list, nearest-first, with the
// bearing precomputed relative to the bot's heading — no bullet sensing (incoming fire is
// inferred from the enemy's energy drop).

import type { RadarContact, SensorPacket } from '../bots/bot-controller'
import type { ArenaState } from './types'
import { ARENA_RULES } from '../data'
import { detAtan2, normalizeAngle } from './math/det-trig'
import { dist } from './math/vec'

export function buildSensorPacket(state: ArenaState, selfId: number): SensorPacket {
  const rules = ARENA_RULES
  const self = state.bots[selfId]

  const contacts: RadarContact[] = []
  for (const bot of state.bots) {
    if (bot.id === selfId || !bot.alive) continue
    contacts.push({
      id: bot.id,
      bearing: normalizeAngle(detAtan2(bot.y - self.y, bot.x - self.x) - self.heading),
      distance: dist(self.x, self.y, bot.x, bot.y),
      heading: bot.heading,
      speed: bot.speed,
      energy: bot.energy,
    })
  }
  contacts.sort((a, b) => a.distance - b.distance)

  // Mines never enter the contact list — the enemy infers a field from where you linger, the same
  // hidden-hazard rule as no-bullet-sensing. Only the owner's own count is surfaced, via mineCount.
  let mineCount = 0
  for (const mine of state.mines) if (mine.ownerId === selfId) mineCount++

  return {
    tick: state.tick,
    timeLeft: (rules.matchTicks - state.tick) / rules.tickRate,
    self: {
      x: self.x,
      y: self.y,
      heading: self.heading,
      gunHeading: self.gunHeading,
      speed: self.speed,
      energy: self.energy,
      gunHeat: self.gunHeat,
      dashCooldown: self.dashCooldown / rules.tickRate,
      mineCount,
      tookDamage: self.tookDamage,
      dealtDamage: self.dealtDamage,
      hitWall: self.hitWall,
    },
    contacts: contacts.slice(0, rules.maxContacts),
  }
}
