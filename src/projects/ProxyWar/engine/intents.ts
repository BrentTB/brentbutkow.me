// Bot output is untrusted — controllers (later: VM programs) can return anything. Everything is
// clamped/defaulted here, once, so the systems downstream never re-validate. Gadget intents
// (dash, dropMine) are also gated by the bot's loadout: an ungranted gadget zeroes to a no-op.

import { Gadget, type BotIntents } from '../bots/bot-controller'
import { ARENA_RULES } from '../data'
import { clamp } from './math/vec'

/** Post-sanitizer intents: every field present, finite, and in range. */
export type SanitizedIntents = {
  throttle: number // [-1, 1]
  turn: number // [-1, 1]
  gunTurn: number // [-1, 1]
  fire: number // 0 = hold, else [minFirePower, maxFirePower]
  dash: 0 | 1 // 1 = dash requested this tick (gated by loadout + engine cooldown)
  dropMine: 0 | 1 // 1 = drop requested this tick (gated by loadout + engine cooldown/cap)
  say: string | null
}

export const NEUTRAL_INTENTS: SanitizedIntents = {
  throttle: 0,
  turn: 0,
  gunTurn: 0,
  fire: 0,
  dash: 0,
  dropMine: 0,
  say: null,
}

function finiteOrZero(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}

/** A gadget intent counts as requested when granted by the loadout and set to any positive value. */
function gatedFlag(raw: number | undefined, granted: boolean): 0 | 1 {
  return granted && finiteOrZero(raw) > 0 ? 1 : 0
}

export function sanitizeIntents(
  raw: BotIntents | null | undefined,
  gadget: Gadget
): SanitizedIntents {
  if (!raw || typeof raw !== 'object') return NEUTRAL_INTENTS
  const fire = finiteOrZero(raw.fire)
  return {
    throttle: clamp(finiteOrZero(raw.throttle), -1, 1),
    turn: clamp(finiteOrZero(raw.turn), -1, 1),
    gunTurn: clamp(finiteOrZero(raw.gunTurn), -1, 1),
    fire: fire <= 0 ? 0 : clamp(fire, ARENA_RULES.minFirePower, ARENA_RULES.maxFirePower),
    dash: gatedFlag(raw.dash, gadget === Gadget.dash),
    dropMine: gatedFlag(raw.dropMine, gadget === Gadget.mines),
    say:
      typeof raw.say === 'string' && raw.say.length > 0
        ? raw.say.slice(0, ARENA_RULES.maxSayLength)
        : null,
  }
}
