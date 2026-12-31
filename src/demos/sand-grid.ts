export const EMPTY = 0
/** Something the sand can't get into, such as a word. */
export const SOLID = 255
export const SHADES = 4

/** Set on a grain that is sliding left. The rest of the number is its shade, from 1. */
const LEFTWARDS = 8

export const shadeOf = (cell: number): number => cell & ~LEFTWARDS

export type SandGrid = {
  columns: number
  rows: number
  cells: Uint8Array
  /** Steps each row still has to be looked at for. A row at 0 is asleep, which keeps a long page cheap. */
  awake: Uint8Array
  /** Rows changed since they were last drawn. */
  dirty: Uint8Array
}

/** How long a row stays awake after something in or beside it moved. */
const AWAKE_STEPS = 3
/** How often a sliding grain turns round when another one is in its way. */
const TURN_CHANCE = 0.3

export const createGrid = (columns: number, rows: number): SandGrid => ({
  columns,
  rows,
  cells: new Uint8Array(columns * rows),
  awake: new Uint8Array(rows).fill(AWAKE_STEPS),
  dirty: new Uint8Array(rows).fill(1),
})

function touch({ awake, dirty, rows }: SandGrid, row: number) {
  dirty[row] = 1
  for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y++) awake[y] = AWAKE_STEPS
}

export function addGrain(grid: SandGrid, x: number, y: number, random: () => number) {
  if (x < 0 || x >= grid.columns || y < 0 || y >= grid.rows) return
  const at = y * grid.columns + x
  if (grid.cells[at] !== EMPTY) return
  grid.cells[at] = 1 + Math.floor(random() * SHADES) + (random() < 0.5 ? LEFTWARDS : 0)
  touch(grid, y)
}

/**
 * Moves every grain that can by one cell. Dry sand piles up on whatever it lands on. Fluid sand slides
 * along a word until it finds an edge to run over, and only piles up at the bottom of the page.
 */
export function stepSand(grid: SandGrid, fluid: boolean, random: () => number) {
  const { columns, rows, cells, awake } = grid
  // Alternates, so sand doesn't lean to one side.
  const way = random() < 0.5 ? 1 : -1
  // Upwards from the bottom, so a grain never moves twice.
  for (let y = rows - 2; y >= 0; y--) {
    if (awake[y] === 0) continue
    awake[y]--
    const row = y * columns
    for (let i = 0; i < columns; i++) {
      const x = way > 0 ? i : columns - 1 - i
      const at = row + x
      const grain = cells[at]
      if (grain === EMPTY || grain === SOLID) continue
      const below = at + columns
      const isFree = (side: number) =>
        x + side >= 0 && x + side < columns && cells[below + side] === EMPTY
      let to = -1
      if (isFree(0)) to = below
      else {
        const side = random() < 0.5 ? -1 : 1
        if (isFree(side)) to = below + side
        else if (isFree(-side)) to = below - side
      }
      if (to >= 0) {
        cells[to] = grain
        cells[at] = EMPTY
        touch(grid, y)
        touch(grid, y + 1)
        continue
      }
      if (!fluid || cells[below] !== SOLID) continue
      awake[y] = AWAKE_STEPS
      const slide = grain & LEFTWARDS ? -1 : 1
      const next = x + slide
      const ahead = next < 0 || next >= columns ? SOLID : cells[at + slide]
      if (ahead === EMPTY) {
        cells[at + slide] = grain
        cells[at] = EMPTY
        touch(grid, y)
        // It has moved to the next cell to be looked at.
        if (slide === way) i++
      } else if (ahead === SOLID || random() < TURN_CHANCE) {
        cells[at] = grain ^ LEFTWARDS
      }
    }
  }
}

export type Box = { left: number; top: number; right: number; bottom: number }

/**
 * A grid of the new size with the same sand in it, around a new set of solid boxes in cells. A box covers
 * only the cells that are wholly inside it, so narrow gaps between words stay open.
 */
export function rebuildGrid(old: SandGrid, columns: number, rows: number, solid: Box[]): SandGrid {
  const next = createGrid(columns, rows)
  for (let y = 0; y < Math.min(rows, old.rows); y++) {
    for (let x = 0; x < Math.min(columns, old.columns); x++) {
      const cell = old.cells[y * old.columns + x]
      if (cell !== SOLID) next.cells[y * columns + x] = cell
    }
  }
  for (const { left, top, right, bottom } of solid) {
    const from = Math.max(0, Math.ceil(left))
    const to = Math.min(columns, Math.floor(right))
    if (to <= from) continue
    for (let y = Math.max(0, Math.ceil(top)); y < Math.min(rows, Math.floor(bottom)); y++) {
      next.cells.fill(SOLID, y * columns + from, y * columns + to)
    }
  }
  return next
}
