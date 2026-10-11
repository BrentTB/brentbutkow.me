import { PointerEvent, RefObject, useCallback, useRef } from 'react'
import { Marker } from '../maze-dungeon.types'
import { MazeGrid } from '../engine/maze/grid'
import { cellAtPoint } from '../render/maze-renderer'

/** How close, in cells, a press has to land to a marker to pick it up. Small cells are hard to hit exactly. */
const GRAB_RADIUS = 1.5

type Markers = { grid: MazeGrid; start: number; goal: number }

type MarkerDragOptions = {
  /** Null while there is no maze to drag on. */
  markers: Markers | null
  onMove(start: number, goal: number): void
}

export type MarkerDragHandlers = {
  onPointerDown(event: PointerEvent<HTMLCanvasElement>): void
  onPointerMove(event: PointerEvent<HTMLCanvasElement>): void
  onPointerUp(event: PointerEvent<HTMLCanvasElement>): void
  onPointerCancel(event: PointerEvent<HTMLCanvasElement>): void
}

/** The cell under the pointer, mapped from CSS pixels into the canvas's own pixels. */
function cellUnder(
  event: PointerEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement,
  grid: MazeGrid
) {
  const rect = canvas.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return -1
  const x = ((event.clientX - rect.left) * canvas.width) / rect.width
  const y = ((event.clientY - rect.top) * canvas.height) / rect.height
  return cellAtPoint(x, y, canvas.width, canvas.height, grid)
}

function distanceInCells(grid: MazeGrid, a: number, b: number) {
  return Math.hypot(
    (a % grid.width) - (b % grid.width),
    Math.floor(a / grid.width) - Math.floor(b / grid.width)
  )
}

/** Which marker a press at `cell` picks up: the nearer one, if either is within reach. */
export function markerNear(markers: Markers, cell: number): Marker | null {
  const toStart = distanceInCells(markers.grid, cell, markers.start)
  const toGoal = distanceInCells(markers.grid, cell, markers.goal)
  if (Math.min(toStart, toGoal) > GRAB_RADIUS) return null
  return toStart <= toGoal ? Marker.start : Marker.goal
}

/**
 * Lets the start and goal markers be dragged around the maze. A move is only reported when the pointer enters
 * a new cell, and never onto the other marker.
 */
export function useMarkerDrag(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { markers, onMove }: MarkerDragOptions
): MarkerDragHandlers {
  const draggingRef = useRef<Marker | null>(null)
  const markersRef = useRef(markers)
  markersRef.current = markers
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      const current = markersRef.current
      if (!canvas || !current) return
      const picked = markerNear(current, cellUnder(event, canvas, current.grid))
      if (!picked) return
      draggingRef.current = picked
      canvas.setPointerCapture?.(event.pointerId)
      event.preventDefault()
    },
    [canvasRef]
  )

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      const current = markersRef.current
      if (!canvas || !current) return
      const cell = cellUnder(event, canvas, current.grid)
      const dragging = draggingRef.current

      if (!dragging) {
        canvas.style.cursor = cell >= 0 && markerNear(current, cell) ? 'grab' : ''
        return
      }
      canvas.style.cursor = 'grabbing'
      if (cell < 0) return
      if (dragging === Marker.start && cell !== current.start && cell !== current.goal) {
        onMoveRef.current(cell, current.goal)
      } else if (dragging === Marker.goal && cell !== current.goal && cell !== current.start) {
        onMoveRef.current(current.start, cell)
      }
    },
    [canvasRef]
  )

  const release = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      if (!draggingRef.current) return
      draggingRef.current = null
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.style.cursor = ''
      if (canvas.hasPointerCapture?.(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    },
    [canvasRef]
  )

  return { onPointerDown, onPointerMove, onPointerUp: release, onPointerCancel: release }
}
