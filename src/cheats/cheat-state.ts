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
  hudVisible: boolean
  /** The cheat whose "Cheat activated" popup is up. */
  notice: Cheat | null
  /** Counts every cheat used, so the same code twice in a row still restarts the popup. */
  activations: number
}

export const INITIAL_CHEAT_STATE: CheatState = {
  health: START_HEALTH,
  armour: 0,
  money: 0,
  stars: 0,
  jetpackOn: false,
  bubblesOn: false,
  bigBangs: 0,
  hudVisible: false,
  notice: null,
  activations: 0,
}

/** The cheats that stay on until they are typed again, and the switch each one flips. */
const TOGGLES: Partial<Record<Cheat, 'jetpackOn' | 'bubblesOn'>> = {
  [Cheat.rocketman]: 'jetpackOn',
  [Cheat.bubbleCars]: 'bubblesOn',
}

/** Whether typing this code now would switch it off. */
export function isCheatOn(state: CheatState, cheat: Cheat): boolean {
  const toggle = TOGGLES[cheat]
  return toggle !== undefined && state[toggle]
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
  }
}

export const applyCheat = (state: CheatState, cheat: Cheat): CheatState => ({
  ...state,
  ...cheatEffect(state, cheat),
  hudVisible: true,
  notice: cheat,
  activations: state.activations + 1,
})

export const loseStar = (state: CheatState): CheatState => ({
  ...state,
  stars: Math.max(state.stars - 1, 0),
})

export const hideHud = (state: CheatState): CheatState => ({ ...state, hudVisible: false })

export const clearNotice = (state: CheatState): CheatState => ({ ...state, notice: null })
