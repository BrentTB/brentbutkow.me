import { Board, Player } from '../othello.types'
import { applyMove, hasLegalMove, opponentOf } from './board'
import { WIN_VALUE, orderedMoves, scorePosition } from './evaluate'
import { Bound, answers, boundFor } from '../../../utils/transposition'

/**
 * Depth-limited negamax with alpha-beta for the hard difficulty.
 *
 * Othello's branching factor is low (around ten), so alpha-beta over corner-first move ordering reaches
 * a useful depth inside a move's worth of thinking time. A table of positions already scored this turn
 * lets each deeper pass try the previous pass's best reply first, which is where most of the pruning
 * comes from. Once few squares remain the
 * search drops its depth cap and plays the game out exactly — the end is where a mistake cannot be
 * taken back, and it is cheap enough to solve there.
 */

/** At or below this many empty squares, the search abandons its depth cap and solves to the end. */
const EXACT_SEARCH_CELLS = 12

/** Far enough outside any real score to open a window with. */
const UNBOUNDED = WIN_VALUE * 4

export type SearchLimits = {
  /** Milliseconds the search may spend. */
  budgetMs?: number
  /** Injected so tests can drive the budget without a wall clock. */
  now?: () => number
  /**
   * Deepest pass to try. Left out, the budget alone decides: a pass that runs out of time is thrown
   * away, so aiming deeper never costs a move. A test on a frozen clock has to set it, or the search
   * never stops.
   */
  maxDepth?: number
}

export type SearchResult = {
  move: number
  score: number
  /** How deep the completed search reached. */
  depth: number
  /** Positions visited, a measure of how much the search did inside its budget. */
  nodes: number
}

type Entry = {
  /** Plies the score looked ahead. A shallower entry still orders moves but cannot answer. */
  depth: number
  score: number
  bound: Bound
  /** The move that scored best, tried first the next time the position comes up. */
  move: number | null
}

const CELL_KEYS = { [Player.dark]: 'x', [Player.light]: 'o' } as const

function positionKey(board: Board, side: Player): string {
  let key = CELL_KEYS[side]
  for (const cell of board.cells) key += cell === null ? '.' : CELL_KEYS[cell]
  return key
}

/** `moves` with `first` moved to the front, when it is one of them. */
function leading(moves: number[], first: number | null): number[] {
  if (first === null || !moves.includes(first)) return moves
  return [first, ...moves.filter((move) => move !== first)]
}

function emptyCount(board: Board): number {
  return board.cells.reduce((count, cell) => count + (cell === null ? 1 : 0), 0)
}

/**
 * Best move for `player`, or null when they have no legal move (the caller passes). Wins are not
 * short-circuited — corner-first ordering finds them early, and the exact endgame proves them anyway.
 */
export function findBestMove(
  board: Board,
  player: Player,
  { budgetMs = 700, now = () => Date.now(), maxDepth = board.cells.length }: SearchLimits = {}
): SearchResult | null {
  const rootMoves = orderedMoves(board, player)
  if (rootMoves.length === 0) return null
  if (rootMoves.length === 1) return { move: rootMoves[0], score: 0, depth: 1, nodes: 0 }

  const deadline = now() + budgetMs
  const outOfTime = () => now() >= deadline
  const exhaustive = emptyCount(board) <= EXACT_SEARCH_CELLS
  const ceiling = exhaustive ? board.cells.length : maxDepth

  const table = new Map<string, Entry>()
  let nodes = 0

  /** Negamax, scored from the side to move. A side with no move passes; neither moving ends it. */
  const search = (
    state: Board,
    side: Player,
    depth: number,
    alphaIn: number,
    beta: number
  ): number => {
    nodes++
    const moves = orderedMoves(state, side)
    if (moves.length === 0) {
      // Neither side able to move ends the game — score it regardless of remaining depth.
      if (!hasLegalMove(state, opponentOf(side))) return scorePosition(state, side)
      // A pass hands the turn over and costs a ply. At the horizon it stops like any other node; letting
      // it recurse past the cap expands the whole remaining tree and blows the search.
      if (depth <= 0) return scorePosition(state, side)
      return -search(state, opponentOf(side), depth - 1, -beta, -alphaIn)
    }
    if (depth <= 0) return scorePosition(state, side)

    const key = positionKey(state, side)
    const entry = table.get(key)
    if (entry !== undefined && entry.depth >= depth && answers(entry, alphaIn, beta))
      return entry.score

    let alpha = alphaIn
    let best = -UNBOUNDED
    let bestMove: number | null = null
    let truncated = false
    for (const move of leading(moves, entry?.move ?? null)) {
      if (outOfTime()) {
        truncated = true
        break
      }
      const { board: next } = applyMove(state, move, side)
      const score = -search(next, opponentOf(side), depth - 1, -beta, -alpha)
      if (score > best) {
        best = score
        bestMove = move
      }
      if (best > alpha) alpha = best
      if (alpha >= beta) break
    }

    // A node that ran out of time, or whose last reply did, saw only part of its tree: not worth keeping.
    if (!truncated && !outOfTime()) {
      table.set(key, { depth, score: best, bound: boundFor(best, alphaIn, beta), move: bestMove })
    }
    return best
  }

  let best = { move: rootMoves[0], score: -UNBOUNDED, depth: 0 }

  // Iterative deepening: every pass leaves a usable answer behind if the budget runs out mid-search, and
  // opens with the last pass's best move so the rest are searched against a good score.
  for (let depth = 2; depth <= ceiling; depth++) {
    let alpha = -UNBOUNDED
    let bestThisPass = { move: best.move, score: -UNBOUNDED }
    let completed = true

    for (const move of leading(rootMoves, best.move)) {
      if (outOfTime()) {
        completed = false
        break
      }
      const { board: next } = applyMove(board, move, player)
      const score = -search(next, opponentOf(player), depth - 1, -UNBOUNDED, -alpha)
      if (score > bestThisPass.score) bestThisPass = { move, score }
      if (score > alpha) alpha = score
    }

    if (outOfTime()) completed = false
    if (completed) best = { ...bestThisPass, depth }
    if (outOfTime()) break
  }

  return { ...best, nodes }
}
