import { CellState } from '../maze-dungeon.types'
import { MazeGrid, Wall } from '../engine/maze/grid'
import { Solution } from '../engine/solve'

/** What a frame needs from a run: the grid, the flood, and where the markers are. */
export type MazeFrame = {
  readonly grid: MazeGrid
  readonly solution: Solution
  readonly start: number
  readonly goal: number
}

export type MazePalette = {
  untouched: string
  carved: string
  frontier: string
  active: string
  cursor: string
  wall: string
  faintWall: string
  path: string
  start: string
  goal: string
  /** The flood, nearest the start first. */
  flood: readonly string[]
}

/** How many shades the flood fades through between the start and the furthest cell reached. */
const FLOOD_SHADES = 40
const FLOOD_ALPHA = { near: 0.6, far: 0.07 }
/** Faint walls first, so solid ones are drawn over them. */
const WALL_PASSES = [true, false] as const

/** Reads the palette off the site's design tokens, once: the canvas cannot use CSS variables directly. */
export function readPalette(element: Element): MazePalette {
  const style = getComputedStyle(element)
  const token = (name: string) => style.getPropertyValue(name).trim()
  const accentRgb = token('--accent-rgb')
  const accent = (alpha: number) => `rgba(${accentRgb}, ${alpha})`

  return {
    untouched: token('--bg'),
    carved: token('--bg-elevated'),
    frontier: accent(0.16),
    active: accent(0.42),
    cursor: token('--accent-strong'),
    wall: token('--text-secondary'),
    faintWall: token('--border'),
    path: token('--text'),
    start: token('--accent'),
    goal: token('--success'),
    flood: Array.from({ length: FLOOD_SHADES }, (_, shade) =>
      accent(FLOOD_ALPHA.near + (FLOOD_ALPHA.far - FLOOD_ALPHA.near) * (shade / (FLOOD_SHADES - 1)))
    ),
  }
}

/** Where the grid sits inside a canvas of the given size: square cells, centred. */
function layoutFor(canvasWidth: number, canvasHeight: number, grid: MazeGrid) {
  const cell = Math.min(canvasWidth / grid.width, canvasHeight / grid.height)
  return {
    cell,
    left: (canvasWidth - cell * grid.width) / 2,
    top: (canvasHeight - cell * grid.height) / 2,
  }
}

/** The cell under a point in canvas coordinates, or -1 outside the grid. */
export function cellAtPoint(
  x: number,
  y: number,
  canvasWidth: number,
  canvasHeight: number,
  grid: MazeGrid
): number {
  const { cell, left, top } = layoutFor(canvasWidth, canvasHeight, grid)
  const column = Math.floor((x - left) / cell)
  const row = Math.floor((y - top) / cell)
  if (column < 0 || row < 0 || column >= grid.width || row >= grid.height) return -1
  return row * grid.width + column
}

/** Both sides of a wall untouched: part of the blank sheet, drawn faintly. */
function isBlank(grid: MazeGrid, a: number, b: number): boolean {
  return grid.state[a] === CellState.untouched && (b < 0 || grid.state[b] === CellState.untouched)
}

/**
 * Draws one frame. Nothing here allocates: the palette is built once, and every shape goes straight into
 * the context's current path.
 */
export function drawMaze(ctx: CanvasRenderingContext2D, frame: MazeFrame, palette: MazePalette) {
  const { grid, solution } = frame
  const canvasWidth = ctx.canvas.width
  const canvasHeight = ctx.canvas.height
  const { width, height } = grid
  // `layoutFor` inlined: it returns an object, and this runs every frame.
  const cell = Math.min(canvasWidth / width, canvasHeight / height)
  const left = (canvasWidth - cell * width) / 2
  const top = (canvasHeight - cell * height) / 2
  const cellCount = width * height
  const reach = Math.max(1, solution.reach)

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
      const shade = Math.min(FLOOD_SHADES - 1, Math.floor((distance / reach) * (FLOOD_SHADES - 1)))
      ctx.fillStyle = palette.flood[shade]
      ctx.fillRect(x, y, cell + 0.5, cell + 0.5)
    }
  }

  if (grid.cursor >= 0) {
    ctx.fillStyle = palette.cursor
    const inset = cell * 0.2
    ctx.fillRect(
      left + (grid.cursor % width) * cell + inset,
      top + Math.floor(grid.cursor / width) * cell + inset,
      cell - inset * 2,
      cell - inset * 2
    )
  }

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

  const { path } = solution
  if (path.length > 1) {
    ctx.beginPath()
    for (let index = 0; index < path.length; index++) {
      const x = left + ((path[index] % width) + 0.5) * cell
      const y = top + (Math.floor(path[index] / width) + 0.5) * cell
      if (index === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(2, cell * 0.28)
    ctx.strokeStyle = palette.path
    ctx.stroke()
  }

  drawMarker(ctx, frame.start, palette.start, grid, left, top, cell)
  drawMarker(ctx, frame.goal, palette.goal, grid, left, top, cell)
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  index: number,
  colour: string,
  grid: MazeGrid,
  left: number,
  top: number,
  cell: number
) {
  ctx.beginPath()
  ctx.arc(
    left + ((index % grid.width) + 0.5) * cell,
    top + (Math.floor(index / grid.width) + 0.5) * cell,
    Math.max(3, cell * 0.32),
    0,
    Math.PI * 2
  )
  ctx.fillStyle = colour
  ctx.fill()
}
