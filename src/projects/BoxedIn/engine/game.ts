import {
  EMPTY,
  FULL_TABLE,
  Placement,
  Position,
  Table,
  cellCountOf,
  cellsOf,
  hasMove,
  isLegal,
  place,
} from './board'
import { ALL_PIECES, ORIENTATIONS, SINGLE_SQUARE, TOTAL_SQUARES, squaresIn } from './pieces'
import { PASS_WIRE, fromWire, toWire } from './wire'

/** Extra points for placing every piece. */
export const ALL_PLACED_BONUS = 15
/** And a few more when the last of them was the single square. */
export const SINGLE_LAST_BONUS = 5

/** The best score there is. */
export const MAX_POINTS = TOTAL_SQUARES + ALL_PLACED_BONUS + SINGLE_LAST_BONUS

export type GameState = Position & {
  /** The seat that opened. */
  firstSeat: number
  /** Every turn so far as wire values, passes included, so whose turn it is stays arithmetic. */
  moves: readonly number[]
  /** The seats that have run out of moves. Nobody comes back from this. */
  out: readonly boolean[]
}

/** One piece on the board, in the order they were played. */
export type PlacedPiece = {
  seat: number
  cells: readonly number[]
}

export type SeatScore = {
  points: number
  /** Squares still in hand. */
  left: number
}

export function createGame(table: Table = FULL_TABLE, firstSeat = 0): GameState {
  return {
    table,
    cells: new Int8Array(cellCountOf(table)).fill(EMPTY),
    hands: table.starts.map(() => ALL_PIECES),
    firstSeat,
    moves: [],
    out: table.starts.map(() => false),
  }
}

/** The seat that made, or will make, the turn at `index`. */
const seatAt = ({ firstSeat, table }: GameState, index: number): number =>
  (firstSeat + index) % table.starts.length

export const turnOf = (game: GameState): number => seatAt(game, game.moves.length)

export const isOver = (game: GameState): boolean => game.out.every(Boolean)

/** Plays a placement for the seat on turn, or returns null if the rules do not allow it. */
export function applyMove(game: GameState, placement: Placement): GameState | null {
  const seat = turnOf(game)
  if (isOver(game) || !isLegal(game, seat, placement)) return null
  return {
    ...game,
    ...place(game, seat, placement),
    moves: [...game.moves, toWire(game.table, placement)],
  }
}

/** Passes for the seat on turn, which puts it out. Null if it still has a move, or the game is over. */
export function applyPass(game: GameState): GameState | null {
  const seat = turnOf(game)
  if (isOver(game) || (!game.out[seat] && hasMove(game, seat))) return null
  return {
    ...game,
    moves: [...game.moves, PASS_WIRE],
    out: game.out.map((isOut, index) => isOut || index === seat),
  }
}

/** Plays every pass that is owed, until somebody can move or everyone is out. */
export function settle(game: GameState): GameState {
  let settled = game
  for (let next = applyPass(settled); next !== null; next = applyPass(settled)) settled = next
  return settled
}

/** Each turn's piece, oldest first. Passes put nothing down, so they are left out. */
export function placedPieces(game: GameState): PlacedPiece[] {
  return game.moves.flatMap((wire, index): PlacedPiece[] => {
    const placement = fromWire(game.table, wire)
    if (placement === null) return []
    return [{ seat: seatAt(game, index), cells: cellsOf(game.table, placement) }]
  })
}

/** Whether the last piece a seat put down was the single square. */
function finishedOnSingle(game: GameState, seat: number): boolean {
  for (let index = game.moves.length - 1; index >= 0; index--) {
    if (seatAt(game, index) !== seat) continue
    const placement = fromWire(game.table, game.moves[index])
    if (placement !== null) return ORIENTATIONS[placement.orientation].piece === SINGLE_SQUARE
  }
  return false
}

export function scores(game: GameState): SeatScore[] {
  return game.hands.map((hand, seat) => {
    const left = squaresIn(hand)
    const bonus =
      left > 0 ? 0 : ALL_PLACED_BONUS + (finishedOnSingle(game, seat) ? SINGLE_LAST_BONUS : 0)
    return { points: TOTAL_SQUARES - left + bonus, left }
  })
}

/** The seats sharing the top score once the game is over; more than one is a draw. Empty until then. */
export function winners(game: GameState): number[] {
  if (!isOver(game)) return []
  const points = scores(game).map((score) => score.points)
  const best = Math.max(...points)
  return points.flatMap((value, seat) => (value === best ? [seat] : []))
}
