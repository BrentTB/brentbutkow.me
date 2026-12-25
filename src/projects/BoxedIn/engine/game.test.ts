import { describe, expect, it } from 'vitest'
import { at, boardWith, handOf, shape } from './test-positions'
import {
  ALL_PLACED_BONUS,
  GameState,
  SINGLE_LAST_BONUS,
  applyMove,
  applyPass,
  createGame,
  isOver,
  placedPieces,
  scores,
  settle,
  turnOf,
  winners,
} from './game'
import { FULL_TABLE, Placement, Position } from './board'
import { TOTAL_SQUARES } from './pieces'
import { PASS_WIRE } from './wire'

const single = shape('0')
const domino = shape('00')

const midGame = (position: Position, rest: Partial<GameState> = {}): GameState => ({
  ...createGame(),
  ...position,
  ...rest,
})

function play(game: GameState, placement: Placement): GameState {
  const next = applyMove(game, placement)
  if (next === null) throw new Error('the test played an illegal move')
  return next
}

/** One square each in open board, so a seat can move for exactly as long as it holds a piece. */
const APART = { 0: [at(3, 3)], 1: [at(15, 3)], 2: [at(15, 15)], 3: [at(3, 15)] }

describe('turns', () => {
  it('go round in seat order from whoever is first', () => {
    const game = createGame(FULL_TABLE, 2)
    expect(turnOf(game)).toBe(2)
    const next = play(game, { orientation: single, cell: FULL_TABLE.starts[2] })
    expect(turnOf(next)).toBe(3)
    expect(placedPieces(next)).toEqual([{ seat: 2, cells: [FULL_TABLE.starts[2]] }])
  })

  it('refuse an illegal move, and a pass from someone who can move', () => {
    const game = createGame()
    expect(applyMove(game, { orientation: single, cell: at(9, 9) })).toBeNull()
    expect(applyPass(game)).toBeNull()
    expect(settle(game)).toBe(game)
  })
})

describe('passes', () => {
  it('skips one colour that is out, and keeps skipping it', () => {
    let game = midGame(boardWith(APART, { 1: 0 }))
    game = settle(play(game, { orientation: domino, cell: at(4, 4) }))
    expect(game.out).toEqual([false, true, false, false])
    expect(game.moves.at(-1)).toBe(PASS_WIRE)
    expect(turnOf(game)).toBe(2)

    game = settle(play(game, { orientation: domino, cell: at(16, 16) }))
    game = settle(play(game, { orientation: domino, cell: at(4, 16) }))
    game = settle(play(game, { orientation: shape('000'), cell: at(6, 5) }))
    expect(turnOf(game)).toBe(2)
    expect(game.moves.filter((move) => move === PASS_WIRE)).toHaveLength(2)
  })

  it('comes straight back to the last colour in when three are out', () => {
    let game = midGame(boardWith(APART, { 1: 0, 2: 0, 3: 0 }))
    game = settle(play(game, { orientation: domino, cell: at(4, 4) }))
    expect(game.out).toEqual([false, true, true, true])
    expect(turnOf(game)).toBe(0)
    expect(isOver(game)).toBe(false)
  })

  it('ends the game when all four are out, after which nothing can be played', () => {
    let game = midGame(boardWith(APART, { 0: handOf(domino), 1: 0, 2: 0, 3: 0 }))
    game = settle(play(game, { orientation: domino, cell: at(4, 4) }))
    expect(isOver(game)).toBe(true)
    expect(applyPass(game)).toBeNull()
    expect(applyMove(game, { orientation: single, cell: at(6, 5) })).toBeNull()
  })
})

describe('scoring', () => {
  it('gives a point per square placed', () => {
    const game = play(createGame(), { orientation: domino, cell: 0 })
    expect(scores(game)[0]).toEqual({ points: 2, left: TOTAL_SQUARES - 2 })
    expect(scores(game)[1]).toEqual({ points: 0, left: TOTAL_SQUARES })
  })

  it('adds a bonus for placing everything, and more for finishing on the single square', () => {
    const lastPieceIs = (orientation: number) =>
      play(midGame(boardWith(APART, { 0: handOf(orientation) })), {
        orientation,
        cell: at(4, 4),
      })
    expect(scores(lastPieceIs(domino))[0].points).toBe(TOTAL_SQUARES + ALL_PLACED_BONUS)
    expect(scores(lastPieceIs(single))[0].points).toBe(
      TOTAL_SQUARES + ALL_PLACED_BONUS + SINGLE_LAST_BONUS
    )
    expect([ALL_PLACED_BONUS, SINGLE_LAST_BONUS]).toEqual([15, 5])
  })

  it('still counts the single square as last after passes and other seats have gone by', () => {
    let game = midGame(boardWith(APART, { 0: handOf(single), 2: 0, 3: 0 }))
    game = settle(play(game, { orientation: single, cell: at(4, 4) }))
    game = settle(play(game, { orientation: domino, cell: at(16, 4) }))
    expect(game.moves.filter((move) => move === PASS_WIRE).length).toBeGreaterThan(1)
    expect(scores(game)[0].points).toBe(TOTAL_SQUARES + ALL_PLACED_BONUS + SINGLE_LAST_BONUS)
  })

  it('names everyone on the top score, and nobody before the end', () => {
    const allOut = [true, true, true, true]
    const long = handOf(shape('00000'))
    const shared = midGame(
      boardWith({}, { 0: long, 1: long, 2: handOf(domino), 3: handOf(domino) })
    )
    expect(winners(shared)).toEqual([])
    expect(winners({ ...shared, out: allOut })).toEqual([2, 3])
    const outright = midGame(boardWith({}, { 0: 0, 1: long, 2: long, 3: long }), { out: allOut })
    expect(winners(outright)).toEqual([0])
  })
})
