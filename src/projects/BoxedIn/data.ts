import { Difficulty } from './engine/bots'
import { ALL_PLACED_BONUS, SINGLE_LAST_BONUS } from './engine/game'
import { PIECE_COUNT } from './engine/pieces'
import { pluralize } from '../../utils/pluralize'
import { Sitter } from './seating'

/** The colours by seat, clockwise from the top left. Blue goes first. */
export const COLOUR_NAMES = ['Blue', 'Yellow', 'Red', 'Green'] as const

export const SITTER_LABELS: Record<Sitter, string> = {
  [Sitter.person]: 'Person',
  [Sitter.sprawler]: 'Sprawler',
  [Sitter.blocker]: 'Blocker',
  [Sitter.stacker]: 'Stacker',
}

/** What each bot is like to play against. */
export const BOT_BLURBS: Record<Exclude<Sitter, typeof Sitter.person>, string> = {
  [Sitter.sprawler]: 'Runs for the open space and takes as much of it as it can.',
  [Sitter.blocker]: 'Goes after whoever is winning and builds on their corners.',
  [Sitter.stacker]: 'Gets rid of the big pieces first and worries about the rest later.',
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.beginner]: 'Beginner',
  [Difficulty.intermediate]: 'Intermediate',
  [Difficulty.hard]: 'Hard',
}

export const DIFFICULTY_BLURBS: Record<Difficulty, string> = {
  [Difficulty.beginner]: 'Happy to be here. Leaves you plenty of space.',
  [Difficulty.intermediate]: "Takes the good spots if you don't get to them first.",
  [Difficulty.hard]: 'Will leave you holding all your big pieces with nowhere to put them.',
}

/** How many people are playing; bots take the other seats. */
export const PEOPLE_OPTIONS = [1, 2, 3, 4] as const
export const PEOPLE_LABELS: Record<number, string> = { 1: '1', 2: '2', 3: '3', 4: '4' }

/** The pieces in table order, for screen readers. The letters are the usual names for the five-square ones. */
export const PIECE_NAMES: readonly string[] = [
  'Single square',
  'Line of 2',
  'Line of 3',
  'Corner of 3',
  'Line of 4',
  'L of 4',
  'T of 4',
  'Square of 4',
  'Zigzag of 4',
  'F of 5',
  'Line of 5',
  'L of 5',
  'N of 5',
  'P of 5',
  'T of 5',
  'U of 5',
  'V of 5',
  'W of 5',
  'Plus of 5',
  'Y of 5',
  'Z of 5',
]

/** What the only person at the table is called. */
const YOU = 'You'

export const gameCopy = {
  title: 'Boxed In',
  tagline:
    'Start in your corner and spread out. Your pieces can only touch each other at the corners, never along a side. Fit in as many as you can before you get boxed in.',
  taglineFun:
    "Your pieces can only touch each other at the corners, never along a side. There's plenty of space, until somebody builds right across the exit.",

  you: YOU,
  bot: 'bot',
  noMoves: 'no moves left',
  allPlaced: 'all placed',

  /** On a seat: what a click does. */
  showOnly: (name: string) => (name === YOU ? 'Show only your pieces' : `Show only ${name}`),
  showEveryone: 'Show everyone',

  yourPieces: 'Your pieces',
  piecesOf: (name: string) => `${name}'s pieces`,

  pickHint: 'Pick a piece. It has to cover one of your dots.',
  firstPickHint: 'Pick a piece. The first one has to cover your corner.',
  aimHint: 'Put it on one of your dots.',
  focusHint: 'The dots are where they can build next.',
  focusOutHint: "They can't place anything else.",
  waiting: (name: string) => `${name} is thinking.`,

  rotate: 'Rotate',
  flip: 'Flip',
  place: 'Place',

  pieceLabel: (name: string, isPlaced: boolean, isStuck: boolean) =>
    isPlaced ? `${name}, placed` : isStuck ? `${name}, doesn't fit anywhere` : name,
  boardLabel: (size: number) =>
    `Board, ${size} by ${size}. Arrow keys move your piece, R rotates it, F flips it and Enter places it.`,
  spot: (row: number, column: number, fits: boolean) =>
    `Row ${row}, column ${column}, ${fits ? 'fits' : "doesn't fit"}`,

  /* The game read out, one line per move. */
  placed: (name: string, squares: number) =>
    `${name} placed ${pluralize(squares, 'square', 'squares')}.`,
  turn: (name: string) => (name === YOU ? 'Your turn.' : `${name} to play.`),
  wins: (name: string) => (name === YOU ? 'You win' : `${name} wins`),
  tie: (names: readonly string[]) => `${names.slice(0, -1).join(', ')} and ${names.at(-1)} tie`,

  squaresLeft: (left: number) =>
    left === 0 ? 'Placed everything' : `${pluralize(left, 'square', 'squares')} left over`,

  undoTitle: 'Go back to your last turn',
  redoTitle: 'Go forward to your next turn',

  peopleLabel: 'People',
  /** The other seats, once the people are in. */
  botsHint: (bots: number) =>
    bots === 0
      ? undefined
      : `${pluralize(bots, 'bot', 'bots')} will take the other ${bots === 1 ? 'seat' : 'seats'}.`,
  seatLabel: (colour: string) => `Who plays ${colour.toLowerCase()}`,
  botsTitle: 'Bots',
  scoringTitle: 'Scoring',
  scoring: `One point for every square you place. Get all ${PIECE_COUNT} pieces down for ${ALL_PLACED_BONUS} more, and another ${SINGLE_LAST_BONUS} if you finish on the single square.`,
  /** The sheet's footnote, once a game is under way. */
  restartNote: "Changing who's playing starts a new game.",

  /** What the settings button says on a wide screen. */
  summary: (people: number, difficulty: Difficulty) =>
    people === PEOPLE_OPTIONS.length
      ? '4 people'
      : `${pluralize(people, 'person', 'people')}, ${DIFFICULTY_LABELS[difficulty].toLowerCase()}`,
}
