export const Cheat = {
  hesoyam: 'hesoyam',
  turnUpTheHeat: 'turnUpTheHeat',
  bringItOn: 'bringItOn',
  aezakmi: 'aezakmi',
  rocketman: 'rocketman',
  bigBang: 'bigBang',
  bubbleCars: 'bubbleCars',
  tank: 'tank',
  eskom: 'eskom',
} as const
export type Cheat = (typeof Cheat)[keyof typeof Cheat]

export type CheatConfig = {
  code: string
  /** What it does, for the clue file and for screen readers. */
  effect: string
  /** Whether the arrow code may pick it. Off for cheats that show nothing on their own. */
  inArrowPool: boolean
}

export const cheats: Record<Cheat, CheatConfig> = {
  [Cheat.hesoyam]: {
    code: 'HESOYAM',
    effect: 'health, $250,000',
    inArrowPool: true,
  },
  [Cheat.turnUpTheHeat]: {
    code: 'TURNUPTHEHEAT',
    effect: 'two more stars',
    inArrowPool: true,
  },
  [Cheat.bringItOn]: {
    code: 'BRINGITON',
    effect: 'all six stars',
    inArrowPool: true,
  },
  [Cheat.aezakmi]: {
    code: 'AEZAKMI',
    effect: 'lose the cops',
    inArrowPool: false,
  },
  [Cheat.rocketman]: {
    code: 'ROCKETMAN',
    effect: 'jetpack cursor',
    inArrowPool: true,
  },
  [Cheat.bigBang]: {
    code: 'BIGBANG',
    effect: 'blow it all up',
    inArrowPool: true,
  },
  [Cheat.bubbleCars]: {
    code: 'BUBBLECARS',
    effect: 'clicks lift off',
    inArrowPool: false,
  },
  [Cheat.tank]: {
    code: 'GIVEUSATANK',
    effect: 'rolls over text',
    inArrowPool: true,
  },
  [Cheat.eskom]: {
    code: 'ESKOM',
    effect: 'lights go out',
    inArrowPool: false,
  },
}

export const cheatIds = Object.values(Cheat)

const ARROWS: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
}

/** The easy one, in the order people remember it and in the real Konami order. Runs a random cheat. */
export const ARROW_CODES = ['↑↑↓↓←←→→', '↑↑↓↓←→←→'] as const

export const LONGEST_CODE = Math.max(
  ...cheatIds.map((id) => cheats[id].code.length),
  ...ARROW_CODES.map((code) => code.length)
)

/** The character a key adds to the typed trail, or null for keys that aren't part of any code. */
export function codeCharacter(key: string): string | null {
  if (key in ARROWS) return ARROWS[key]
  return key.length === 1 ? key.toUpperCase() : null
}

/** What a code gets you in Professional mode, where none of them work. */
export const CHEATS_REFUSED = 'This site is too professional for cheats to work.'
export const LOAD_SHEDDING_REFUSED = 'This site is too professional for load shedding.'

/** The refusal for a code, or for the arrow code when null. Load shedding is never called a cheat. */
export const refusalOf = (cheat: Cheat | null): { title: string; text: string } =>
  cheat === Cheat.eskom
    ? { title: 'load shedding', text: LOAD_SHEDDING_REFUSED }
    : { title: 'cheats', text: CHEATS_REFUSED }

/** The cheat this whole line spells, in any case. */
export function cheatForCode(line: string): Cheat | null {
  const code = line.trim().toUpperCase()
  return cheatIds.find((id) => cheats[id].code === code) ?? null
}

/** The cheat the trail has just finished spelling, whatever was typed before it. */
export const cheatAtEndOf = (trail: string): Cheat | null =>
  cheatIds.find((id) => trail.endsWith(cheats[id].code)) ?? null

export const endsWithArrowCode = (trail: string): boolean =>
  ARROW_CODES.some((code) => trail.endsWith(code))
