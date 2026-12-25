import { createRef } from 'react'
import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGame } from '../../engine/game'
import { DEFAULT_SEATING } from '../../seating'
import { Board, TOUCH_LIFT } from './Board'
import { boardScene } from './board-scene'

const scene = boardScene({
  game: createGame(),
  seating: DEFAULT_SEATING,
  focus: null,
  mover: 0,
  held: null,
})
/** The board's width on the page, so a square is 10 pixels. */
const SIDE = scene.size * 10

const setUp = (isHolding = true) => {
  const handlers = { onAim: vi.fn(), onNudge: vi.fn(), onPlace: vi.fn() }
  render(
    <Board
      canvasRef={createRef()}
      scene={scene}
      label="Board"
      isHolding={isHolding}
      {...handlers}
    />
  )
  return { ...handlers, board: screen.getByRole('application') }
}

/** jsdom's pointer events drop these fields, so they are put back by hand. */
function point(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp',
  target: HTMLElement,
  pointerType: string,
  [clientX, clientY]: readonly [number, number]
) {
  const event = createEvent[type](target)
  for (const [key, value] of Object.entries({ pointerType, clientX, clientY, button: 0 })) {
    Object.defineProperty(event, key, { value })
  }
  fireEvent(target, event)
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, SIDE, SIDE)
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Board', () => {
  it('aims with the mouse and places on a click', () => {
    const { board, onAim, onPlace } = setUp()
    point('pointerMove', board, 'mouse', [35, 50])
    expect(onAim).toHaveBeenLastCalledWith({ x: 3.5, y: 5 })
    point('pointerUp', board, 'mouse', [35, 50])
    expect(onPlace).toHaveBeenCalledOnce()
  })

  it('aims above a finger, and lifting it never places the piece', () => {
    const { board, onAim, onPlace } = setUp()
    point('pointerDown', board, 'touch', [35, 50])
    point('pointerMove', board, 'touch', [45, 90])
    expect(onAim).toHaveBeenLastCalledWith({ x: 4.5, y: 9 - TOUCH_LIFT })
    point('pointerUp', board, 'touch', [45, 90])
    fireEvent.click(board)
    expect(onPlace).not.toHaveBeenCalled()
  })

  it('moves with the arrow keys and places with Enter', () => {
    const { board, onNudge, onPlace } = setUp()
    fireEvent.keyDown(board, { key: 'ArrowDown' })
    expect(onNudge).toHaveBeenCalledExactlyOnceWith(0, 1)
    fireEvent.keyDown(board, { key: 'Enter' })
    expect(onPlace).toHaveBeenCalledOnce()
  })

  it('ignores all of it with no piece in hand, so the page can scroll', () => {
    const { board, onAim, onNudge, onPlace } = setUp(false)
    point('pointerDown', board, 'mouse', [35, 50])
    point('pointerUp', board, 'mouse', [35, 50])
    expect(fireEvent.keyDown(board, { key: 'ArrowDown' })).toBe(true)
    for (const handler of [onAim, onNudge, onPlace]) expect(handler).not.toHaveBeenCalled()
  })
})
