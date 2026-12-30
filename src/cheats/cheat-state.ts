import { DEFAULT_STAGE, Outage, startOutage } from '../loadShedding/load-shedding'
import { Cheat } from './cheat-codes'

export const MAX_STARS = 6
export const HEAT_STARS = 2
const START_HEALTH = 35
export const FULL_STAT = 100
/** What HESOYAM leaves you with: full health, and armour that has seen some use. */
export const CHEAT_ARMOUR = 60
export const CASH_PER_CHEAT = 250_000
/** The most the eight-digit counter can show. */
export const MAX_MONEY = 99_999_999

export type CheatState = {
  health: number
  armour: number
  money: number
  stars: number
  jetpackOn: boolean
  bubblesOn: boolean
  /** How many times the page has been blown up. Each new one sets off another. */
  bigBangs: number
  /** How many tanks have been asked for. Each new one drives across once. */
  tanks: number
  /** The load shedding that is on, or null while there is power. */
  outage: Outage | null
  hudVisible: boolean
  /** The cheat whose "Cheat activated" popup is up. */
  notice: Cheat | null
  /** Counts every cheat used, so the same code twice in a row still restarts the popup. */
  activations: number
  /** Whether the "too professional" note is up. */
  refused: boolean
  /** The cheat it turned down, or null when that was the arrow code. */
  refusedCheat: Cheat | null
  /** Counts every code turned down, so another one restarts the note. */
  refusals: number
}

export const INITIAL_CHEAT_STATE: CheatState = {
  health: START_HEALTH,
  armour: 0,
  money: 0,
  stars: 0,
  jetpackOn: false,
  bubblesOn: false,
  bigBangs: 0,
  tanks: 0,
  outage: null,
  hudVisible: false,
  notice: null,
  activations: 0,
  refused: false,
  refusedCheat: null,
  refusals: 0,
}

/** The cheats that stay on until they are typed again, and the part of the state that says so. */
const TOGGLES: Partial<Record<Cheat, 'jetpackOn' | 'bubblesOn' | 'outage'>> = {
  [Cheat.rocketman]: 'jetpackOn',
  [Cheat.bubbleCars]: 'bubblesOn',
  [Cheat.eskom]: 'outage',
}

/** Whether typing this code now would switch it off. */
export function isCheatOn(state: CheatState, cheat: Cheat): boolean {
  const toggle = TOGGLES[cheat]
  return toggle !== undefined && Boolean(state[toggle])
}

/** Whether this cheat has a switch and it is off, as it is right after the code is typed a second time. */
export const isCheatSwitchedOff = (state: CheatState, cheat: Cheat): boolean =>
  cheat in TOGGLES && !isCheatOn(state, cheat)

function cheatEffect(state: CheatState, cheat: Cheat): Partial<CheatState> {
  switch (cheat) {
    case Cheat.hesoyam:
      return {
        health: FULL_STAT,
        armour: CHEAT_ARMOUR,
        money: Math.min(state.money + CASH_PER_CHEAT, MAX_MONEY),
      }
    case Cheat.turnUpTheHeat:
      return { stars: Math.min(state.stars + HEAT_STARS, MAX_STARS) }
    case Cheat.bringItOn:
      return { stars: MAX_STARS }
    case Cheat.aezakmi:
      return { stars: 0 }
    case Cheat.rocketman:
      return { jetpackOn: !state.jetpackOn }
    case Cheat.bigBang:
      return { bigBangs: state.bigBangs + 1 }
    case Cheat.bubbleCars:
      return { bubblesOn: !state.bubblesOn }
    case Cheat.tank:
      return { tanks: state.tanks + 1 }
    case Cheat.eskom:
      return { outage: state.outage ? null : startOutage(DEFAULT_STAGE) }
  }
}

export function applyCheat(state: CheatState, cheat: Cheat): CheatState {
  const changed = { ...state, ...cheatEffect(state, cheat) }
  // Load shedding has a notice of its own, and nothing to do with the game.
  if (cheat === Cheat.eskom) return changed
  return { ...changed, hudVisible: true, notice: cheat, activations: state.activations + 1 }
}

export const refuseCheat = (state: CheatState, cheat: Cheat | null): CheatState => ({
  ...state,
  refused: true,
  refusedCheat: cheat,
  refusals: state.refusals + 1,
})

export const clearRefusal = (state: CheatState): CheatState => ({ ...state, refused: false })

/** Ends whatever is going on, for a switch to Professional mode. Keeps what the HUD has counted up. */
export const stopCheats = ({
  health,
  armour,
  money,
  activations,
  refusals,
}: CheatState): CheatState => ({
  ...INITIAL_CHEAT_STATE,
  health,
  armour,
  money,
  activations,
  refusals,
})

export const loseStar = (state: CheatState): CheatState => ({
  ...state,
  stars: Math.max(state.stars - 1, 0),
})

export const hideHud = (state: CheatState): CheatState => ({ ...state, hudVisible: false })

export const clearNotice = (state: CheatState): CheatState => ({ ...state, notice: null })
