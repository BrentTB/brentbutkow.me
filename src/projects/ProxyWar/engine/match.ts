// The fixed-tick match driver — the one deterministic-but-impure layer: it holds the opaque
// controller instances and feeds their sanitized intents into the pure updateArena. Intents
// persist between thinks (the future VM's starvation semantic: budget exhausted → keep doing
// what you were doing).

import { gadgetOf, type HouseBot } from '../bots/bot-controller'
import { ARENA_RULES } from '../data'
import { createMatchState, updateArena } from './arena'
import { NEUTRAL_INTENTS, sanitizeIntents, type SanitizedIntents } from './intents'
import { splitmix32, deriveSeed } from './math/random'
import type { ReplayKey } from './replay/replay-key'
import type { RecordedMatch } from './replay/recording'
import { buildSensorPacket } from './sensors'
import { MatchOutcome, type ArenaState } from './types'

const DT = 1 / ARENA_RULES.tickRate

/** The two combatants: index in the tuple is the bot's slot id for the whole match. */
export type MatchBots = readonly [HouseBot, HouseBot]

export type BatchEntry = {
  key: ReplayKey
  outcome: MatchOutcome
  winnerId: number | null
  ticks: number
  finalEnergies: number[]
}

function runMatch(
  key: ReplayKey,
  bots: MatchBots,
  retainStates: boolean
): { states: ArenaState[]; intentsLog: SanitizedIntents[][]; final: ArenaState } {
  const rules = ARENA_RULES
  const controllers = bots.map((bot) => bot.create())
  const gadgets = bots.map(gadgetOf)
  controllers.forEach((controller, i) =>
    controller.init({
      selfId: i,
      arena: {
        width: rules.arenaWidth,
        height: rules.arenaHeight,
        tickRate: rules.tickRate,
        thinkInterval: rules.thinkInterval,
        matchSeconds: rules.matchTicks / rules.tickRate,
      },
      rules,
      rand: splitmix32(deriveSeed(key.seed, i)),
    })
  )

  let state = createMatchState(key)
  const states: ArenaState[] = [state]
  const intentsLog: SanitizedIntents[][] = []
  const intents = controllers.map(() => NEUTRAL_INTENTS)

  // resolveOutcome guarantees an outcome by matchTicks; the guard is a belt against engine bugs.
  while (!state.outcome && state.tick <= rules.matchTicks) {
    if (state.tick % rules.thinkInterval === 0) {
      for (let i = 0; i < controllers.length; i++) {
        if (!state.bots[i].alive) continue
        intents[i] = sanitizeIntents(controllers[i].think(buildSensorPacket(state, i)), gadgets[i])
      }
    }
    state = updateArena(state, intents, DT)
    if (retainStates) {
      states.push(state)
      intentsLog.push([...intents])
    }
  }
  return { states, intentsLog, final: state }
}

/** Simulates the full match up front, retaining every tick's state — watching is playback. */
export function simulateMatch(key: ReplayKey, bots: MatchBots): RecordedMatch {
  const { states, intentsLog, final } = runMatch(key, bots, true)
  return {
    key,
    states,
    intents: intentsLog,
    outcome: final.outcome ?? MatchOutcome.draw,
    winnerId: final.winnerId,
  }
}

/** Headless sweep for the W/L table — outcomes only, no state retention. */
export function runBatch(keys: readonly ReplayKey[], bots: MatchBots): BatchEntry[] {
  return keys.map((key) => {
    const { final } = runMatch(key, bots, false)
    return {
      key,
      outcome: final.outcome ?? MatchOutcome.draw,
      winnerId: final.winnerId,
      ticks: final.tick,
      finalEnergies: final.bots.map((bot) => bot.energy),
    }
  })
}
