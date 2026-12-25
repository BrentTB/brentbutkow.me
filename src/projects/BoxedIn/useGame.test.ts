import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { legalMoves } from './engine/board'
import { turnOf } from './engine/game'
import { DEFAULT_SEATING, Seating, withPeople } from './seating'
import { useGame } from './useGame'

const setUp = (seating: Seating = DEFAULT_SEATING) => {
  const { result } = renderHook(() => useGame(seating))
  /** Plays the first legal move for whoever is on turn. */
  const playNext = () =>
    act(() => {
      const { game, play } = result.current
      play(legalMoves(game, turnOf(game))[0])
    })
  return { result, playNext }
}

describe('useGame', () => {
  it('ignores a placement that is not legal', () => {
    const { result } = setUp()
    const before = result.current.game
    act(() => result.current.play({ orientation: 0, cell: 200 }))
    expect(result.current.game).toBe(before)
  })

  it('undoes to your last turn, bots included, and redoes the same way', () => {
    const { result, playNext } = setUp()
    for (let turn = 0; turn < 4; turn++) playNext()
    const yourTurn = result.current.game
    expect(turnOf(yourTurn)).toBe(0)

    act(() => result.current.undo())
    expect(result.current.game.moves).toHaveLength(0)
    expect(result.current.canUndo).toBe(false)
    act(() => result.current.redo())
    expect(result.current.game).toBe(yourTurn)
  })

  it('undoes your move while the bots are still answering it', () => {
    const { result, playNext } = setUp()
    playNext()
    playNext()
    act(() => result.current.undo())
    expect(result.current.game.moves).toHaveLength(0)
  })

  it('steps one person at a time when several are playing', () => {
    const { result, playNext } = setUp(withPeople(DEFAULT_SEATING, 4))
    playNext()
    playNext()
    act(() => result.current.undo())
    expect(result.current.game.moves).toHaveLength(1)
  })

  it('can undo a new game, but not a change of table', () => {
    const { result, playNext } = setUp()
    for (let turn = 0; turn < 4; turn++) playNext()
    const old = result.current.game
    act(() => result.current.newGame())
    expect(result.current.game.moves).toHaveLength(0)
    expect(result.current.gameNumber).toBe(1)
    act(() => result.current.undo())
    expect(result.current.game).toBe(old)

    act(() => result.current.resetGame())
    expect(result.current.game.moves).toHaveLength(0)
    expect(result.current.canUndo).toBe(false)
  })
})
