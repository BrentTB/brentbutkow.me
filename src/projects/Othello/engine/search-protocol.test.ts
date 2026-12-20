import { describe, expect, it } from 'vitest'
import { BoardSize, Player } from '../othello.types'
import { createBoard, legalMoves } from './board'
import { answerSearch, isSearchRequest, isSearchResponse } from './search-protocol'

const board = createBoard(BoardSize.standard)
const request = { id: 3, board, player: Player.dark, budgetMs: 50 }

describe('search protocol', () => {
  it('answers a request with a legal move under the same id', () => {
    const response = answerSearch(request)
    expect(response.id).toBe(3)
    expect(legalMoves(board, Player.dark)).toContain(response.move)
  })

  it('answers null when the player has no move', () => {
    const cells = new Array(BoardSize.small * BoardSize.small).fill(Player.dark)
    cells[0] = null
    const stuck = { cells, size: BoardSize.small }
    expect(answerSearch({ ...request, board: stuck, player: Player.light }).move).toBeNull()
  })

  it('accepts a well-formed request', () => {
    expect(isSearchRequest(request)).toBe(true)
  })

  it.each([
    ['a missing id', { ...request, id: undefined }],
    ['an unknown player', { ...request, player: 'blue' }],
    ['a board size Othello does not offer', { ...request, board: { cells: [], size: 3 } }],
    ['a cell count that does not match the size', { ...request, board: { ...board, cells: [] } }],
    ['a junk cell', { ...request, board: { ...board, cells: board.cells.map(() => 7) } }],
    ['a negative budget', { ...request, budgetMs: -1 }],
    ['a non-object', 'search please'],
  ])('rejects a request with %s', (_label, value) => {
    expect(isSearchRequest(value)).toBe(false)
  })

  it('checks a response shape', () => {
    expect(isSearchResponse({ id: 1, move: 19 })).toBe(true)
    expect(isSearchResponse({ id: 1, move: null })).toBe(true)
    expect(isSearchResponse({ id: 1, move: '19' })).toBe(false)
    expect(isSearchResponse(null)).toBe(false)
  })
})
