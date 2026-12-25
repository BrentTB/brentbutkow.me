import { Rng, pickWeighted } from '../../../utils/rng'
import { Placement, Position, Reach, cellsOf, hasMove, legalMoves, place, reachOf } from './board'
import { ALL_PIECES, squaresIn } from './pieces'

/** How a bot likes to play. */
export const Personality = {
  sprawler: 'sprawler',
  blocker: 'blocker',
  stacker: 'stacker',
} as const
export type Personality = (typeof Personality)[keyof typeof Personality]

/** How well it plays. */
export const Difficulty = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  hard: 'hard',
} as const
export type Difficulty = (typeof Difficulty)[keyof typeof Difficulty]

export type BotStyle = {
  personality: Personality
  difficulty: Difficulty
}

/** What a personality cares about, as points per unit. */
type Weights = {
  /** Each square in the piece. */
  size: number
  /** Each new corner it can build from afterwards. */
  open: number
  /** Each corner taken from whoever is ahead. */
  block: number
  /** Each step nearer the middle, early in the game only. */
  middle: number
}

/* Tuned over 1,000 games a tier, so each wins its fair share. The balance run in bots.test.ts checks it. */
const WEIGHTS: Record<Personality, Weights> = {
  [Personality.sprawler]: { size: 3, open: 1.6, block: 0.4, middle: 1.2 },
  [Personality.blocker]: { size: 2.8, open: 0.6, block: 2.6, middle: 0.6 },
  [Personality.stacker]: { size: 4, open: 0.25, block: 0.15, middle: 0.65 },
}

/** How many of its own pieces a bot has down before the middle stops mattering. */
const OPENING_PIECES = 6
/** The most the seeded noise adds to a score: enough to vary equal moves, not to change a mind. */
const NOISE = 1.5
/** How many of its best moves a beginner picks between. */
const BEGINNER_CHOICES = 24
/** How many of its best moves the hard tier plays forward. */
const HARD_CANDIDATES = 12

type ScoredMove = { placement: Placement; score: number }

const pieceCount = (position: Position, seat: number): number => {
  let missing = ALL_PIECES & ~position.hands[seat]
  let count = 0
  for (; missing !== 0; missing &= missing - 1) count++
  return count
}

/**
 * The other seats holding the fewest squares, so blocking goes after the lead rather than a person. Someone
 * with no moves left cannot be blocked, so they are passed over.
 */
function leadersAgainst(position: Position, seat: number): number[] {
  const rivals = position.hands.flatMap((hand, other) =>
    other !== seat && hasMove(position, other) ? [{ other, left: squaresIn(hand) }] : []
  )
  const fewest = Math.min(...rivals.map(({ left }) => left))
  return rivals.flatMap(({ other, left }) => (left === fewest ? [other] : []))
}

/**
 * Scores every legal move for a seat. Only adds and multiplies: those give the same answer in every
 * browser, which functions like `Math.hypot` and `Math.exp` do not promise.
 */
function scoreMoves(
  position: Position,
  seat: number,
  weights: Weights,
  noise: () => number,
  reach: Reach = reachOf(position, seat)
): ScoredMove[] {
  const { table, cells } = position
  const { size } = table
  const moves = legalMoves(position, seat, reach)

  const contested = new Uint8Array(cells.length)
  for (const leader of leadersAgainst(position, seat)) {
    for (const anchor of reachOf(position, leader).anchors) contested[anchor] = 1
  }
  const isOpening = pieceCount(position, seat) < OPENING_PIECES

  // Stamped with the move's number rather than cleared for each one.
  const covered = new Int32Array(cells.length)
  const counted = new Int32Array(cells.length)

  return moves.map((placement, index) => {
    const stamp = index + 1
    const own = cellsOf(table, placement)
    for (const cell of own) covered[cell] = stamp

    let opened = 0
    let blocked = 0
    let nearest = 0
    for (const cell of own) {
      const x = cell % size
      const y = (cell - x) / size
      blocked += contested[cell]
      nearest = Math.max(
        nearest,
        size - Math.abs(x - (size - 1) / 2) - Math.abs(y - (size - 1) / 2)
      )

      for (let dy = -1; dy <= 1; dy += 2) {
        for (let dx = -1; dx <= 1; dx += 2) {
          const cornerX = x + dx
          const cornerY = y + dy
          if (cornerX < 0 || cornerY < 0 || cornerX >= size || cornerY >= size) continue
          const corner = cornerY * size + cornerX
          if (counted[corner] === stamp || covered[corner] === stamp) continue
          if (reach.open[corner] === 0 || reach.isAnchor[corner] === 1) continue
          const alongside =
            (cornerX > 0 && covered[corner - 1] === stamp) ||
            (cornerX < size - 1 && covered[corner + 1] === stamp) ||
            (cornerY > 0 && covered[corner - size] === stamp) ||
            (cornerY < size - 1 && covered[corner + size] === stamp)
          if (alongside) continue
          counted[corner] = stamp
          opened++
        }
      }
    }

    const score =
      own.length * weights.size +
      opened * weights.open +
      blocked * weights.block +
      (isOpening ? nearest * weights.middle : 0) +
      noise()
    return { placement, score }
  })
}

/** Best first. Equal scores keep the order the moves were found in. */
const ranked = (moves: readonly ScoredMove[]): ScoredMove[] =>
  [...moves].sort((a, b) => b.score - a.score)

const best = (moves: readonly ScoredMove[]): ScoredMove | undefined =>
  moves.reduce<ScoredMove | undefined>(
    (top, move) => (top === undefined || move.score > top.score ? move : top),
    undefined
  )

const NO_NOISE = () => 0

/** Plays one reply for each other seat in turn, each taking its own best-looking move. */
function playRound(position: Position, seat: number): Position {
  const seats = position.table.starts.length
  let next = position
  for (let step = 1; step < seats; step++) {
    const other = (seat + step) % seats
    const reply = best(scoreMoves(next, other, WEIGHTS[Personality.sprawler], NO_NOISE))
    if (reply !== undefined) next = place(next, other, reply.placement)
  }
  return next
}

/** How much a seat could still do: one for each empty cell some legal move of its would cover. */
function roomFor(position: Position, seat: number): number {
  const reachable = new Uint8Array(position.cells.length)
  let room = 0
  for (const placement of legalMoves(position, seat)) {
    for (const cell of cellsOf(position.table, placement)) {
      if (reachable[cell] === 1) continue
      reachable[cell] = 1
      room++
    }
  }
  return room
}

/** The candidate that leaves the seat the most room after everyone has replied. */
function mostRoom(
  position: Position,
  seat: number,
  candidates: readonly ScoredMove[]
): ScoredMove | undefined {
  return best(
    candidates.map(({ placement }) => ({
      placement,
      score: roomFor(playRound(place(position, seat, placement), seat), seat),
    }))
  )
}

/**
 * A bot's move, or null when it has none. The same position, style and rng state always give the same
 * move, and the work is capped by counts and never by the clock, so a slow phone agrees with a fast laptop.
 */
export function chooseMove(
  position: Position,
  seat: number,
  { personality, difficulty }: BotStyle,
  rng: Rng
): Placement | null {
  const moves = ranked(scoreMoves(position, seat, WEIGHTS[personality], () => rng() * NOISE))
  switch (difficulty) {
    case Difficulty.beginner: {
      const choices = moves.slice(0, BEGINNER_CHOICES)
      const floor = choices.at(-1)?.score ?? 0
      const weights = choices.map(({ score }) => score - floor)
      return pickWeighted(choices, weights, rng)?.placement ?? null
    }
    case Difficulty.intermediate:
      return moves[0]?.placement ?? null
    case Difficulty.hard:
      return mostRoom(position, seat, moves.slice(0, HARD_CANDIDATES))?.placement ?? null
  }
}
