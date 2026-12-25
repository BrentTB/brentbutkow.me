import { describe, expect, it } from 'vitest'
import { reachOf } from '../../engine/board'
import { GameState, applyMove, createGame, turnOf } from '../../engine/game'
import { legalMoves } from '../../engine/board'
import { DEFAULT_SEATING } from '../../seating'
import { boardScene } from './board-scene'

/** The first legal move for each seat in turn. */
function playTurns(turns: number): GameState {
  let game = createGame()
  for (let turn = 0; turn < turns; turn++) {
    const next = applyMove(game, legalMoves(game, turnOf(game))[0])
    if (next === null) throw new Error('a listed move was refused')
    game = next
  }
  return game
}

const base = { seating: DEFAULT_SEATING, focus: null, mover: 0, held: null }

describe('boardScene', () => {
  it('rings the bots’ moves since you last played, and nothing older', () => {
    const { pieces } = boardScene({ ...base, game: playTurns(8) })
    expect(pieces.map(({ seat, isRecent }) => [seat, isRecent])).toEqual([
      [0, false],
      [1, false],
      [2, false],
      [3, false],
      [0, false],
      [1, true],
      [2, true],
      [3, true],
    ])
  })

  it('greys everyone but the player being looked at, and shows their corners', () => {
    const game = playTurns(4)
    const { pieces, dots } = boardScene({ ...base, game, focus: 2 })
    expect(pieces.map(({ isGrey }) => isGrey)).toEqual([true, true, false, true])
    expect(pieces.some(({ isRecent }) => isRecent)).toBe(false)
    expect(dots).toEqual({ seat: 2, cells: reachOf(game, 2).anchors })
  })

  it('still greys the others on the final board, with no corners to build from', () => {
    const game = { ...playTurns(4), out: [true, true, true, true] }
    const { pieces, dots } = boardScene({ ...base, game, mover: null, focus: 1 })
    expect(pieces.map(({ isGrey }) => isGrey)).toEqual([true, false, true, true])
    expect(dots).toBeNull()
  })

  it('shows a start square until it is covered', () => {
    expect(boardScene({ ...base, game: playTurns(3) }).starts.map(({ seat }) => seat)).toEqual([3])
  })

  it('puts the held piece where it is aimed', () => {
    const held = { piece: 1, orientation: 1, spot: { x: 4, y: 2 }, fits: false, byKeyboard: false }
    const { ghost } = boardScene({ ...base, game: createGame(), held })
    expect(ghost).toEqual({ seat: 0, cells: [44, 45], fits: false })
    const unaimed = boardScene({ ...base, game: createGame(), held: { ...held, spot: null } })
    expect(unaimed.ghost).toBeNull()
  })
})
