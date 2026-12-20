import { GridDimensions } from '../maze-dungeon.types'
import { Solution } from '../engine/solve'

/** What every frame needs from a run, whatever it is building: the flood, the path, and the markers. */
export type RouteFrame<G extends GridDimensions = GridDimensions> = {
  readonly grid: G
  readonly solution: Solution
  readonly start: number
  readonly goal: number
}

export type GridPalette = {
  /** Unbuilt maze cells and dungeon rock. */
  untouched: string
  /** Carved maze cells and dungeon floor. */
  carved: string
  /** Laid over the floor where a dungeon corridor runs, so corridors read apart from rooms. */
  corridor: string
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

/** Reads the palette off the site's design tokens, once: the canvas cannot use CSS variables directly. */
export function readPalette(element: Element): GridPalette {
  const style = getComputedStyle(element)
  const token = (name: string) => style.getPropertyValue(name).trim()
  const accentRgb = token('--accent-rgb')
  const accent = (alpha: number) => `rgba(${accentRgb}, ${alpha})`

  return {
    untouched: token('--bg'),
    carved: token('--bg-elevated'),
    corridor: token('--surface-strong'),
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

/** Which flood shade a cell `distance` moves from the start gets, when the flood has reached `reach`. */
export function floodShade(distance: number, reach: number): number {
  return Math.min(
    FLOOD_SHADES - 1,
    Math.floor((distance / Math.max(1, reach)) * (FLOOD_SHADES - 1))
  )
}

/** The cell under a point in canvas coordinates, or -1 outside the grid. Square cells, centred. */
export function cellAtPoint(
  x: number,
  y: number,
  canvasWidth: number,
  canvasHeight: number,
  grid: GridDimensions
): number {
  const cell = Math.min(canvasWidth / grid.width, canvasHeight / grid.height)
  const column = Math.floor((x - (canvasWidth - cell * grid.width) / 2) / cell)
  const row = Math.floor((y - (canvasHeight - cell * grid.height) / 2) / cell)
  if (column < 0 || row < 0 || column >= grid.width || row >= grid.height) return -1
  return row * grid.width + column
}

/** The square marking the cell an algorithm is working on. */
export function drawCursor(
  ctx: CanvasRenderingContext2D,
  cursor: number,
  width: number,
  palette: GridPalette,
  left: number,
  top: number,
  cell: number
) {
  if (cursor < 0) return
  const inset = cell * 0.2
  ctx.fillStyle = palette.cursor
  ctx.fillRect(
    left + (cursor % width) * cell + inset,
    top + Math.floor(cursor / width) * cell + inset,
    cell - inset * 2,
    cell - inset * 2
  )
}

/** The solved path and the two markers, on top of everything else. */
export function drawRoute(
  ctx: CanvasRenderingContext2D,
  frame: RouteFrame,
  palette: GridPalette,
  left: number,
  top: number,
  cell: number
) {
  const { width } = frame.grid
  const { path } = frame.solution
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

  drawMarker(ctx, frame.start, palette.start, width, left, top, cell)
  drawMarker(ctx, frame.goal, palette.goal, width, left, top, cell)
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  index: number,
  colour: string,
  width: number,
  left: number,
  top: number,
  cell: number
) {
  // A dungeon has nowhere to put its markers until it has been dug.
  if (index < 0) return
  ctx.beginPath()
  ctx.arc(
    left + ((index % width) + 0.5) * cell,
    top + (Math.floor(index / width) + 0.5) * cell,
    Math.max(3, cell * 0.32),
    0,
    Math.PI * 2
  )
  ctx.fillStyle = colour
  ctx.fill()
}
