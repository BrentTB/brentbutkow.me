import { Tile } from '../../maze-dungeon.types'

export type DungeonGrid = {
  width: number
  height: number
  /** A `Tile` per cell, row-major. */
  tiles: Uint8Array
  /** The cell the algorithm is working on, or -1. */
  cursor: number
}

export function createDungeonGrid(width: number, height: number): DungeonGrid {
  return { width, height, tiles: new Uint8Array(width * height).fill(Tile.rock), cursor: -1 }
}

export function isOpen(grid: DungeonGrid, cell: number): boolean {
  return cell >= 0 && cell < grid.tiles.length && grid.tiles[cell] !== Tile.rock
}

/** Writes the open cells one step from `cell` (no diagonals) into `out`; returns the count. */
export function openNeighbours(grid: DungeonGrid, cell: number, out: number[]): number {
  const x = cell % grid.width
  let count = 0
  if (cell >= grid.width && isOpen(grid, cell - grid.width)) out[count++] = cell - grid.width
  if (x + 1 < grid.width && isOpen(grid, cell + 1)) out[count++] = cell + 1
  if (cell + grid.width < grid.tiles.length && isOpen(grid, cell + grid.width)) {
    out[count++] = cell + grid.width
  }
  if (x > 0 && isOpen(grid, cell - 1)) out[count++] = cell - 1
  return count
}

/** Every open cell connected to `from`, as a list, plus how far each is in moves. */
export function floodFrom(grid: DungeonGrid, from: number) {
  const distance = new Int32Array(grid.tiles.length).fill(-1)
  const reached = [from]
  distance[from] = 0
  const scratch: number[] = []
  for (let head = 0; head < reached.length; head++) {
    const count = openNeighbours(grid, reached[head], scratch)
    for (let index = 0; index < count; index++) {
      const next = scratch[index]
      if (distance[next] >= 0) continue
      distance[next] = distance[reached[head]] + 1
      reached.push(next)
    }
  }
  return { reached, distance }
}

/**
 * Two open cells about as far apart as the dungeon allows, for the entrance and exit. Two sweeps: the cell
 * furthest from anywhere, then the cell furthest from that. Exact on a tree, close enough on a cave.
 */
export function farthestPair(grid: DungeonGrid): { start: number; goal: number } {
  const first = grid.tiles.findIndex((tile) => tile !== Tile.rock)
  if (first < 0) return { start: -1, goal: -1 }
  const furthest = (from: number) => {
    const { reached } = floodFrom(grid, from)
    return reached[reached.length - 1]
  }
  const start = furthest(first)
  return { start, goal: furthest(start) }
}
