import { describe, it, expect, afterEach, vi } from 'vitest'
import { PointerEvent } from 'react'
import { renderHook, cleanup } from '@testing-library/react'
import { Marker } from '../maze-dungeon.types'
import { createMazeGrid } from '../engine/maze/grid'
import { markerNear, useMarkerDrag } from './useMarkerDrag'

// A 10x5 grid on a 100x50 canvas shown at half size: one cell is 10 canvas pixels, 5 CSS pixels.
const grid = createMazeGrid(10, 5)
const CSS_CELL = 5

function makeCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 100
  canvas.height = 50
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 50,
    height: 25,
    right: 50,
    bottom: 25,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  })
  return canvas
}

/** A pointer event over the centre of cell (column, row). */
function at(column: number, row: number) {
  return {
    clientX: (column + 0.5) * CSS_CELL,
    clientY: (row + 0.5) * CSS_CELL,
    pointerId: 1,
    preventDefault: () => {},
  } as unknown as PointerEvent<HTMLCanvasElement>
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function setup(start = 0, goal = 49) {
  const canvas = makeCanvas()
  const onMove = vi.fn()
  const { result } = renderHook(() =>
    useMarkerDrag({ current: canvas }, { markers: { grid, start, goal }, onMove })
  )
  return { handlers: result.current, onMove, canvas }
}

describe('markerNear', () => {
  it('picks the nearer marker within reach, and nothing further away', () => {
    const markers = { grid, start: 0, goal: 49 }
    expect(markerNear(markers, 1)).toBe(Marker.start)
    expect(markerNear(markers, 48)).toBe(Marker.goal)
    expect(markerNear(markers, 25)).toBeNull()
  })
})

describe('useMarkerDrag', () => {
  it('drags the start marker one new cell at a time', () => {
    const { handlers, onMove } = setup()

    handlers.onPointerDown(at(0, 0))
    handlers.onPointerMove(at(3, 2))
    expect(onMove).toHaveBeenLastCalledWith(23, 49)

    handlers.onPointerUp(at(3, 2))
    handlers.onPointerMove(at(5, 2))
    expect(onMove).toHaveBeenCalledOnce()
  })

  it('drags the goal marker', () => {
    const { handlers, onMove } = setup()
    handlers.onPointerDown(at(9, 4))
    handlers.onPointerMove(at(9, 0))
    expect(onMove).toHaveBeenLastCalledWith(0, 9)
  })

  it('ignores a press away from both markers', () => {
    const { handlers, onMove } = setup()
    handlers.onPointerDown(at(5, 2))
    handlers.onPointerMove(at(6, 2))
    expect(onMove).not.toHaveBeenCalled()
  })

  it('never drops one marker onto the other', () => {
    const { handlers, onMove } = setup(0, 2)
    handlers.onPointerDown(at(0, 0))
    handlers.onPointerMove(at(2, 0))
    expect(onMove).not.toHaveBeenCalled()
  })

  it('shows a grab cursor over a marker', () => {
    const { handlers, canvas } = setup()
    handlers.onPointerMove(at(0, 0))
    expect(canvas.style.cursor).toBe('grab')
    handlers.onPointerMove(at(5, 2))
    expect(canvas.style.cursor).toBe('')
  })

  it('does nothing while there are no markers to drag, as in a dungeon still being dug', () => {
    const canvas = makeCanvas()
    const onMove = vi.fn()
    const { result } = renderHook(() =>
      useMarkerDrag({ current: canvas }, { markers: null, onMove })
    )

    result.current.onPointerDown(at(0, 0))
    result.current.onPointerMove(at(3, 2))

    expect(onMove).not.toHaveBeenCalled()
    expect(canvas.style.cursor).toBe('')
  })
})
