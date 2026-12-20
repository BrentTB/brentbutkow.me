import { Board, Player, isBoardSize } from '../othello.types'
import { legalMoves } from './board'
import { findBestMove } from './search'

/** What the page asks the search worker: the best move for `player`, within `budgetMs`. */
export type SearchRequest = {
  id: number
  board: Board
  player: Player
  budgetMs: number
}

/** The worker's reply: the chosen cell, or null when `player` has no move and must pass. */
export type SearchResponse = {
  id: number
  move: number | null
}

const isPlayer = (value: unknown): value is Player =>
  value === Player.dark || value === Player.light

const isCell = (value: unknown): boolean => value === null || isPlayer(value)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

function isBoard(value: unknown): value is Board {
  if (!isRecord(value) || !isBoardSize(value.size) || !Array.isArray(value.cells)) return false
  return value.cells.length === value.size * value.size && value.cells.every(isCell)
}

export function isSearchRequest(value: unknown): value is SearchRequest {
  return (
    isRecord(value) &&
    Number.isInteger(value.id) &&
    isBoard(value.board) &&
    isPlayer(value.player) &&
    typeof value.budgetMs === 'number' &&
    value.budgetMs >= 0
  )
}

export function isSearchResponse(value: unknown): value is SearchResponse {
  return (
    isRecord(value) &&
    Number.isInteger(value.id) &&
    (value.move === null || Number.isInteger(value.move))
  )
}

/** The hard tier's move, falling back to the first legal cell if the search comes back empty. */
export function answerSearch({ id, board, player, budgetMs }: SearchRequest): SearchResponse {
  const move =
    findBestMove(board, player, { budgetMs })?.move ?? legalMoves(board, player)[0] ?? null
  return { id, move }
}
