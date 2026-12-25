import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { applyMove, createGame } from './engine/game'
import { FLIPPED, ORIENTATIONS, ORIENTATIONS_OF, TURNED } from './engine/pieces'
import { shape } from './engine/test-positions'
import { useHeldPiece } from './useHeldPiece'

const pieceOf = (drawing: string) => ORIENTATIONS[shape(drawing)].piece
const domino = pieceOf('00')
const corner = pieceOf('00/0.')

const setUp = () =>
  renderHook(({ game, canHold }) => useHeldPiece(game, canHold), {
    initialProps: { game: createGame(), canHold: true },
  })

describe('useHeldPiece', () => {
  it('picks a piece up as dealt, and puts it back on a second pick', () => {
    const { result } = setUp()
    act(() => result.current.pick(domino))
    expect(result.current.held).toMatchObject({ piece: domino, spot: null, fits: false })
    expect(result.current.held?.orientation).toBe(ORIENTATIONS_OF[domino][0])
    expect(result.current.placement).toBeNull()
    act(() => result.current.pick(domino))
    expect(result.current.held).toBeNull()
  })

  it('offers a placement only while it is aimed somewhere legal', () => {
    const { result } = setUp()
    act(() => result.current.pick(domino))
    act(() => result.current.aim({ x: 1, y: 0.5 }))
    expect(result.current.placement).toEqual({ orientation: shape('00'), cell: 0 })
    act(() => result.current.aim({ x: 10, y: 10 }))
    expect(result.current.held?.fits).toBe(false)
    expect(result.current.placement).toBeNull()
  })

  it('turns and flips', () => {
    const { result } = setUp()
    act(() => result.current.pick(corner))
    const dealt = ORIENTATIONS_OF[corner][0]
    act(() => result.current.turn())
    expect(result.current.held?.orientation).toBe(TURNED[dealt])
    act(() => result.current.flip())
    expect(result.current.held?.orientation).toBe(FLIPPED[TURNED[dealt]])
  })

  it('starts the arrow keys somewhere legal, moves a square a press, and stops at the edge', () => {
    const { result } = setUp()
    act(() => result.current.pick(domino))
    act(() => result.current.nudge(1, 0))
    expect(result.current.held).toMatchObject({
      spot: { x: 0, y: 0 },
      fits: true,
      byKeyboard: true,
    })
    act(() => result.current.nudge(1, 0))
    expect(result.current.held).toMatchObject({ spot: { x: 1, y: 0 }, fits: false })
    act(() => result.current.nudge(0, -1))
    expect(result.current.held?.spot).toEqual({ x: 1, y: 0 })
    act(() => result.current.aim({ x: 5, y: 5 }))
    expect(result.current.held?.byKeyboard).toBe(false)
  })

  it('goes back in the hand when the position changes or the turn ends', () => {
    const { result, rerender } = setUp()
    const game = createGame()
    rerender({ game, canHold: true })
    act(() => result.current.pick(domino))
    expect(result.current.held).not.toBeNull()
    rerender({ game, canHold: false })
    expect(result.current.held).toBeNull()
    const next = applyMove(game, { orientation: 0, cell: 0 })
    if (next === null) throw new Error('the opening move was refused')
    rerender({ game: next, canHold: true })
    expect(result.current.held).toBeNull()
  })
})
