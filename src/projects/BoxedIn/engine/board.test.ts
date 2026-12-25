import { describe, expect, it } from 'vitest'
import { seededRng } from '../../../utils/rng'
import {
  FULL_TABLE,
  Placement,
  cellCountOf,
  cellsOf,
  hasMove,
  isLegal,
  legalMoves,
  place,
  placeablePieces,
  reachOf,
} from './board'
import { applyMove, createGame, isOver, settle, turnOf } from './game'
import { ORIENTATIONS, hasPiece, squaresIn } from './pieces'
import { at, boardWith, handOf, shape } from './test-positions'

const single = shape('0')
const domino = shape('00')
const LAST = FULL_TABLE.size - 1

describe('the first piece', () => {
  it('must cover its own corner, for every seat', () => {
    const game = createGame()
    const corners = [at(0, 0), at(LAST, 0), at(LAST, LAST), at(0, LAST)]
    corners.forEach((corner, seat) => {
      expect(isLegal(game, seat, { orientation: single, cell: corner })).toBe(true)
      expect(isLegal(game, (seat + 1) % 4, { orientation: single, cell: corner })).toBe(false)
    })
    expect(isLegal(game, 0, { orientation: single, cell: at(5, 5) })).toBe(false)
  })
})

describe('later pieces', () => {
  const position = boardWith({ 0: [at(5, 5)], 1: [at(8, 5)] })

  it('may touch their own colour at a corner', () => {
    expect(isLegal(position, 0, { orientation: domino, cell: at(6, 6) })).toBe(true)
  })

  it('may not touch their own colour along a side, even while touching a corner', () => {
    expect(isLegal(position, 0, { orientation: domino, cell: at(6, 5) })).toBe(false)
    expect(isLegal(position, 0, { orientation: shape('00/.0'), cell: at(5, 6) })).toBe(false)
  })

  it('may not float free of their own colour', () => {
    expect(isLegal(position, 0, { orientation: domino, cell: at(12, 12) })).toBe(false)
  })

  it('may sit alongside another colour, but not on top of it', () => {
    expect(isLegal(position, 0, { orientation: domino, cell: at(6, 4) })).toBe(true)
    const beside = boardWith({ 0: [at(5, 5)], 1: [at(8, 6)] })
    expect(isLegal(beside, 0, { orientation: domino, cell: at(6, 6) })).toBe(true)
    const covered = boardWith({ 0: [at(5, 5)], 1: [at(7, 6)] })
    expect(isLegal(covered, 0, { orientation: domino, cell: at(6, 6) })).toBe(false)
  })

  it('must still be in the hand', () => {
    const without = boardWith({ 0: [at(5, 5)] }, { 0: handOf(single) })
    expect(isLegal(without, 0, { orientation: domino, cell: at(6, 6) })).toBe(false)
    expect(isLegal(without, 0, { orientation: single, cell: at(6, 6) })).toBe(true)
  })
})

describe('the edges of the board', () => {
  const long = shape('00000')
  const tall = shape('0/0/0/0/0')

  it('stops a piece hanging off any side', () => {
    const corners = boardWith({ 0: [at(LAST - 2, 3), at(3, LAST - 2)] })
    expect(isLegal(corners, 0, { orientation: domino, cell: at(LAST - 1, 4) })).toBe(true)
    expect(isLegal(corners, 0, { orientation: long, cell: at(LAST - 1, 4) })).toBe(false)
    expect(isLegal(corners, 0, { orientation: tall, cell: at(4, LAST - 1) })).toBe(false)
    expect(isLegal(corners, 0, { orientation: domino, cell: -1 })).toBe(false)
    expect(isLegal(corners, 0, { orientation: domino, cell: cellCountOf(FULL_TABLE) })).toBe(false)
  })

  it('does not wrap a corner or a side round to the next row', () => {
    const rightEdge = boardWith({ 0: [at(LAST, 5)] })
    expect(reachOf(rightEdge, 0).anchors).toEqual([at(LAST - 1, 4), at(LAST - 1, 6)])
    expect(reachOf(rightEdge, 0).open[at(0, 6)]).toBe(1)
    const leftEdge = boardWith({ 0: [at(0, 5)] })
    expect(reachOf(leftEdge, 0).anchors).toEqual([at(1, 4), at(1, 6)])
    expect(reachOf(leftEdge, 0).open[at(LAST, 4)]).toBe(1)
  })
})

/** Every legal placement found the slow way: by trying each orientation on each cell. */
function bruteForce(position: Parameters<typeof legalMoves>[0], seat: number): Placement[] {
  const reach = reachOf(position, seat)
  const found: Placement[] = []
  ORIENTATIONS.forEach((_, orientation) => {
    for (let cell = 0; cell < cellCountOf(position.table); cell++) {
      if (isLegal(position, seat, { orientation, cell }, reach)) found.push({ orientation, cell })
    }
  })
  return found
}

const sorted = (moves: readonly Placement[]) =>
  moves.map(({ orientation, cell }) => orientation * 1000 + cell).sort((a, b) => a - b)

describe('finding moves', () => {
  it('lists each legal placement once, and agrees with hasMove and placeablePieces', () => {
    for (const seed of [1, 2, 3]) {
      const rng = seededRng(seed)
      let game = createGame()
      while (!isOver(game)) {
        for (const seat of [0, 1, 2, 3]) {
          const moves = legalMoves(game, seat)
          expect(hasMove(game, seat)).toBe(moves.length > 0)
          const pieces = placeablePieces(game, seat)
          expect(new Set(moves.map((move) => ORIENTATIONS[move.orientation].piece))).toEqual(
            new Set(Array.from({ length: 21 }, (_, n) => n).filter((n) => hasPiece(pieces, n)))
          )
          // The slow check on every sixth turn: enough to see openings, middles and ends.
          if (game.moves.length % 6 === 0) {
            expect(sorted(moves)).toEqual(sorted(bruteForce(game, seat)))
          }
        }
        const moves = legalMoves(game, turnOf(game))
        const next = applyMove(game, moves[Math.floor(rng() * moves.length)])
        if (next === null) throw new Error('a listed move was refused')
        game = settle(next)
      }
    }
  })
})

describe('placing', () => {
  it('fills the cells, spends the piece and leaves the old position alone', () => {
    const before = createGame()
    const placement = { orientation: domino, cell: 0 }
    const after = place(before, 0, placement)
    expect(cellsOf(FULL_TABLE, placement).map((cell) => after.cells[cell])).toEqual([0, 0])
    expect(squaresIn(after.hands[0])).toBe(squaresIn(before.hands[0]) - 2)
    expect(after.hands[1]).toBe(before.hands[1])
    expect(before.cells[0]).not.toBe(0)
  })
})
