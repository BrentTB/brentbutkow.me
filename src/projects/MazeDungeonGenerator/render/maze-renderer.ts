import { CellState } from '../maze-dungeon.types'
import { MazeGrid, Wall } from '../engine/maze/grid'
import { GridPalette, RouteFrame, drawCursor, drawRoute, floodShade } from './overlay'

/** Faint walls first, so solid ones are drawn over them. */
const WALL_PASSES = [true, false] as const

/** Both sides of a wall untouched: part of the blank sheet, drawn faintly. */
function isBlank(grid: MazeGrid, a: number, b: number): boolean {
  return grid.state[a] === CellState.untouched && (b < 0 || grid.state[b] === CellState.untouched)
}

/**
 * Draws one frame. Nothing here allocates: the palette is built once, and every shape goes straight into
 * the context's current path.
 */
export function drawMaze(
  ctx: CanvasRenderingContext2D,
  frame: RouteFrame<MazeGrid>,
  palette: GridPalette
) {
  const { grid, solution } = frame
  const canvasWidth = ctx.canvas.width
  const canvasHeight = ctx.canvas.height
  const { width, height } = grid
  const cell = Math.min(canvasWidth / width, canvasHeight / height)
  const left = (canvasWidth - cell * width) / 2
  const top = (canvasHeight - cell * height) / 2
  const cellCount = width * height

  ctx.clearRect(0, 0, canvasWidth, canvasHeight)
  ctx.fillStyle = palette.untouched
  ctx.fillRect(left, top, cell * width, cell * height)

  // Cells: carved floor, then whatever the algorithm or the flood is doing on top.
  for (let index = 0; index < cellCount; index++) {
    const state = grid.state[index]
    if (state === CellState.untouched) continue
    const x = left + (index % width) * cell
    const y = top + Math.floor(index / width) * cell

    ctx.fillStyle =
      state === CellState.frontier
        ? palette.frontier
        : state === CellState.active
          ? palette.active
          : palette.carved
    // A hair of overlap so neighbouring cells never show a seam of background between them.
    ctx.fillRect(x, y, cell + 0.5, cell + 0.5)

    const distance = solution.distance[index]
    if (distance >= 0) {
      ctx.fillStyle = palette.flood[floodShade(distance, solution.reach)]
      ctx.fillRect(x, y, cell + 0.5, cell + 0.5)
    }
  }

  drawCursor(ctx, grid.cursor, width, palette, left, top, cell)

  // Walls in two passes: faint where both sides are still blank, solid wherever the maze has reached.
  ctx.lineCap = 'square'
  ctx.lineWidth = Math.max(1, cell * 0.12)
  for (const faint of WALL_PASSES) {
    ctx.beginPath()
    for (let index = 0; index < cellCount; index++) {
      const walls = grid.walls[index]
      const column = index % width
      const row = Math.floor(index / width)
      const x = left + column * cell
      const y = top + row * cell

      const east = column + 1 < width ? index + 1 : -1
      const south = row + 1 < height ? index + width : -1
      if (walls & Wall.east && isBlank(grid, index, east) === faint) {
        ctx.moveTo(x + cell, y)
        ctx.lineTo(x + cell, y + cell)
      }
      if (walls & Wall.south && isBlank(grid, index, south) === faint) {
        ctx.moveTo(x, y + cell)
        ctx.lineTo(x + cell, y + cell)
      }
      // The outer north and west edges belong to the first row and column.
      if (row === 0 && isBlank(grid, index, -1) === faint) {
        ctx.moveTo(x, y)
        ctx.lineTo(x + cell, y)
      }
      if (column === 0 && isBlank(grid, index, -1) === faint) {
        ctx.moveTo(x, y)
        ctx.lineTo(x, y + cell)
      }
    }
    ctx.strokeStyle = faint ? palette.faintWall : palette.wall
    ctx.stroke()
  }

  drawRoute(ctx, frame, palette, left, top, cell)
}
