// The pure heart: createMatchState(key) → ArenaState, updateArena(state, intents, dt) → ArenaState.
// 100% data → data — controllers are driven outside, by match.ts. Bot ids double as array indices
// into state.bots and the intents array.

import {
  ArenaEventType,
  MatchOutcome,
  type ArenaEvent,
  type ArenaState,
  type BotState,
} from './types'
import type { SanitizedIntents } from './intents'
import type { ReplayKey } from './replay/replay-key'
import { ARENA_RULES } from '../data'
import { SeededRandom, deriveSeed } from './math/random'
import { normalizeAngle } from './math/det-trig'
import { stepMovement } from './systems/movement'
import { stepCombat } from './systems/combat'
import { stepMines } from './systems/mines'

/** Stream index for world randomness — bots 0 and 1 own their own indices. */
const WORLD_STREAM = 2

function spawnBot(id: number, rng: SeededRandom): BotState {
  const rules = ARENA_RULES
  // Facing bots in opposite thirds: legible openings, varied by seed.
  const margin = rules.botRadius + 60
  const thirdWidth = rules.arenaWidth / 3 - margin
  const x =
    id % 2 === 0
      ? rng.range(margin, margin + thirdWidth)
      : rng.range(rules.arenaWidth - margin - thirdWidth, rules.arenaWidth - margin)
  const y = rng.range(margin, rules.arenaHeight - margin)
  const heading = normalizeAngle(rng.range(0, Math.PI * 2))
  return {
    id,
    x,
    y,
    heading,
    gunHeading: heading,
    speed: 0,
    energy: rules.startEnergy,
    gunHeat: 0,
    alive: true,
    ramCooldown: 0,
    dashCooldown: 0,
    mineCooldown: 0,
    tookDamage: 0,
    dealtDamage: 0,
    hitWall: false,
    say: '',
    sayTicksLeft: 0,
  }
}

export function createMatchState(key: ReplayKey): ArenaState {
  const rng = new SeededRandom(deriveSeed(key.seed, WORLD_STREAM))
  return {
    tick: 0,
    bots: [spawnBot(0, rng), spawnBot(1, rng)],
    bullets: [],
    nextBulletId: 0,
    mines: [],
    nextMineId: 0,
    suddenDeath: false,
    events: [],
    outcome: null,
    winnerId: null,
    rngState: rng.getState(),
  }
}

function resolveOutcome(
  bots: BotState[],
  nextTick: number
): Pick<ArenaState, 'outcome' | 'winnerId'> {
  const rules = ARENA_RULES
  const alive = bots.filter((b) => b.alive)
  if (alive.length === 0) return { outcome: MatchOutcome.doubleKo, winnerId: null }
  if (alive.length === 1 && bots.length > 1)
    return { outcome: MatchOutcome.destruction, winnerId: alive[0].id }
  if (nextTick >= rules.matchTicks) {
    const sorted = [...alive].sort((a, b) => b.energy - a.energy)
    if (sorted[0].energy - sorted[1].energy <= rules.drawEnergyMargin)
      return { outcome: MatchOutcome.draw, winnerId: null }
    return { outcome: MatchOutcome.timeout, winnerId: sorted[0].id }
  }
  return { outcome: null, winnerId: null }
}

/**
 * Advances the world exactly one tick. Pure: builds a fresh state, never touches the input.
 * `intents[i]` is bot i's current (persistent, pre-sanitized) intents.
 */
export function updateArena(
  state: ArenaState,
  intents: SanitizedIntents[],
  dt: number
): ArenaState {
  const rules = ARENA_RULES
  const events: ArenaEvent[] = []
  const bots = state.bots.map((b) => ({ ...b }))

  // Think ticks reset the since-last-think sensor deltas — match.ts built this tick's sensor
  // packets from the previous state before calling in.
  if (state.tick % rules.thinkInterval === 0) {
    for (const bot of bots) {
      bot.tookDamage = 0
      bot.dealtDamage = 0
      bot.hitWall = false
    }
  }

  for (const bot of bots) {
    if (!bot.alive) continue
    const moved = stepMovement(bot, intents[bot.id], dt)
    bot.x = moved.x
    bot.y = moved.y
    bot.heading = moved.heading
    bot.gunHeading = moved.gunHeading
    bot.speed = moved.speed
    // Dash bookkeeping: the burst itself happened inside stepMovement; charge the cost + cooldown
    // here, and otherwise tick the cooldown down.
    if (moved.dashTriggered) {
      bot.energy -= rules.dashCost
      bot.dashCooldown = rules.dashCooldownTicks
      events.push({
        type: ArenaEventType.dash,
        botId: bot.id,
        energyDelta: -rules.dashCost,
        x: bot.x,
        y: bot.y,
      })
    } else {
      bot.dashCooldown = Math.max(0, bot.dashCooldown - 1)
    }
    if (moved.wallHit) {
      bot.hitWall = true
      if (moved.wallDamage > 0) {
        bot.energy -= moved.wallDamage
        events.push({
          type: ArenaEventType.wallHit,
          botId: bot.id,
          energyDelta: -moved.wallDamage,
          x: bot.x,
          y: bot.y,
        })
      }
    }
  }

  const combat = stepCombat(
    bots,
    state.bullets,
    intents,
    state.nextBulletId,
    state.tick,
    dt,
    events
  )

  const mineStep = stepMines(bots, state.mines, intents, state.nextMineId, events)

  for (const bot of bots) {
    if (!bot.alive) continue
    const say = intents[bot.id].say
    if (say !== null) {
      bot.say = say
      bot.sayTicksLeft = rules.sayDurationTicks
    } else if (bot.sayTicksLeft > 0) {
      bot.sayTicksLeft -= 1
      if (bot.sayTicksLeft === 0) bot.say = ''
    }
  }

  for (const bot of bots) {
    if (bot.alive && bot.energy <= 0) {
      bot.alive = false
      bot.speed = 0
      events.push({
        type: ArenaEventType.death,
        botId: bot.id,
        energyDelta: 0,
        x: bot.x,
        y: bot.y,
      })
    }
  }

  const nextTick = state.tick + 1
  return {
    tick: nextTick,
    rngState: state.rngState,
    bots,
    bullets: combat.bullets,
    nextBulletId: combat.nextBulletId,
    mines: mineStep.mines,
    nextMineId: mineStep.nextMineId,
    suddenDeath: state.tick / rules.tickRate >= rules.suddenDeathStartSeconds,
    events,
    ...resolveOutcome(bots, nextTick),
  }
}
