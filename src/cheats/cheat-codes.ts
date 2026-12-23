export const Cheat = {
  hesoyam: 'hesoyam',
  turnUpTheHeat: 'turnUpTheHeat',
  bringItOn: 'bringItOn',
  aezakmi: 'aezakmi',
  rocketman: 'rocketman',
  bigBang: 'bigBang',
  bubbleCars: 'bubbleCars',
} as const
export type Cheat = (typeof Cheat)[keyof typeof Cheat]

export type CheatConfig = {
  code: string
  /** What it does, for the clue file and for screen readers. */
  effect: string
  /** Off means the code does nothing until Fun mode is on. */
  allowedInProfessional: boolean
  /** Whether the arrow code may pick it. Off for cheats that show nothing on their own. */
  inArrowPool: boolean
}

export const cheats: Record<Cheat, CheatConfig> = {
  [Cheat.hesoyam]: {
    code: 'HESOYAM',
    effect: 'health, $250,000',
    allowedInProfessional: true,
    inArrowPool: true,
  },
  [Cheat.turnUpTheHeat]: {
    code: 'TURNUPTHEHEAT',
    effect: 'two more stars',
    allowedInProfessional: true,
    inArrowPool: true,
  },
  [Cheat.bringItOn]: {
    code: 'BRINGITON',
    effect: 'all six stars',
    allowedInProfessional: true,
    inArrowPool: true,
  },
  [Cheat.aezakmi]: {
    code: 'AEZAKMI',
    effect: 'lose the cops',
    allowedInProfessional: true,
    inArrowPool: false,
  },
  [Cheat.rocketman]: {
    code: 'ROCKETMAN',
    effect: 'jetpack cursor',
    allowedInProfessional: true,
    inArrowPool: true,
  },
  [Cheat.bigBang]: {
    code: 'BIGBANG',
    effect: 'blow it all up',
    allowedInProfessional: true,
    inArrowPool: true,
  },
  [Cheat.bubbleCars]: {
    code: 'BUBBLECARS',
    effect: 'clicks lift off',
    allowedInProfessional: true,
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

export const isCheatAllowed = (id: Cheat, isFunMode: boolean): boolean =>
  isFunMode || cheats[id].allowedInProfessional

/** The cheat this whole line spells, in any case. */
export function cheatForCode(line: string, isFunMode: boolean): Cheat | null {
  const code = line.trim().toUpperCase()
  return cheatIds.find((id) => cheats[id].code === code && isCheatAllowed(id, isFunMode)) ?? null
}

/** The cheat the trail has just finished spelling, whatever was typed before it. */
export const cheatAtEndOf = (trail: string, isFunMode: boolean): Cheat | null =>
  cheatIds.find((id) => trail.endsWith(cheats[id].code) && isCheatAllowed(id, isFunMode)) ?? null

export const endsWithArrowCode = (trail: string): boolean =>
  ARROW_CODES.some((code) => trail.endsWith(code))
