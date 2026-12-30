import { Cheat, cheats } from '../../../../cheats/cheat-codes'

// Narrow enough to read on a phone without scrolling sideways.
const WIDTH = 30
const CODE_WIDTH = 14
const SMUDGE = '░'

/** Which letters of each code the coffee got to. */
const SMUDGED: Record<Cheat, readonly number[]> = {
  [Cheat.hesoyam]: [],
  [Cheat.turnUpTheHeat]: [6, 7, 8],
  [Cheat.bringItOn]: [7, 8],
  [Cheat.aezakmi]: [3],
  [Cheat.rocketman]: [6, 7],
  [Cheat.bigBang]: [1],
  [Cheat.bubbleCars]: [2, 3, 4],
  [Cheat.tank]: [7, 8],
  [Cheat.eskom]: [2],
}

const smudge = (cheat: Cheat): string =>
  [...cheats[cheat].code]
    .map((letter, index) => (SMUDGED[cheat].includes(index) ? SMUDGE : letter))
    .join('')

const row = (text = ''): string => `│ ${text.padEnd(WIDTH)} │`

// The bottom right corner is ripped away, taking the end of the arrow code with it. The tear slants
// down through the gap between the two columns. Carets sit level with the turn of a line-drawn corner.
const tornCorner = [
  `│ ${'↑ ↑ ↓ ↓ ← ←'.padEnd(CODE_WIDTH)} /${'^'.repeat(WIDTH - CODE_WIDTH - 1)}┘`,
  `│${' '.repeat(CODE_WIDTH + 1)}/`,
  `└${'^'.repeat(CODE_WIDTH + 1)}`,
]

/** `cat .cheats`: a page torn out of a games magazine. */
export const cheatSheet = (): string[] => [
  `┌${'─'.repeat(WIDTH + 2)}┐`,
  row(`${'CHEATS!!!'.padEnd(WIDTH - 'page 47'.length)}page 47`),
  row(),
  row('type them here, or anywhere'),
  row(),
  ...Object.values(Cheat).map((id) => row(`${smudge(id).padEnd(CODE_WIDTH)}${cheats[id].effect}`)),
  ...tornCorner,
]
