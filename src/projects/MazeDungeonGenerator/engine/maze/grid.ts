import { CellState } from '../../maze-dungeon.types'

/** One bit per side of a cell. A set bit is a standing wall. */
export const Wall = { north: 1, east: 2, south: 4, west: 8 } as const
export type Wall = (typeof Wall)[keyof typeof Wall]

const ALL_WALLS = Wall.north | Wall.east | Wall.south | Wall.west

type Direction = { wall: Wall; opposite: Wall; dx: number; dy: number }

export const DIRECTIONS: readonly Direction[] = [
  { wall: Wall.north, opposite: Wall.south, dx: 0, dy: -1 },
  { wall: Wall.east, opposite: Wall.west, dx: 1, dy: 0 },
  { wall: Wall.south, opposite: Wall.north, dx: 0, dy: 1 },
  { wall: Wall.west, opposite: Wall.east, dx: -1, dy: 0 },
]

export type MazeGrid = {
  width: number
  height: number
  /** Wall bits per cell, row-major. */
  walls: Uint8Array
  /** A `CellState` per cell, so the renderer can show what the algorithm is doing. */
  state: Uint8Array
  /** The cell the algorithm is working on, or -1. */
  cursor: number
}

export function createMazeGrid(width: number, height: number): MazeGrid {
  return {
    width,
    height,
    walls: new Uint8Array(width * height).fill(ALL_WALLS),
    state: new Uint8Array(width * height).fill(CellState.untouched),
    cursor: -1,
  }
}

/** The cell one step from `cell` in `direction`, or -1 off the edge. */
export function step(grid: MazeGrid, cell: number, direction: Direction): number {
  const x = (cell % grid.width) + direction.dx
  const y = Math.floor(cell / grid.width) + direction.dy
  if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) return -1
  return y * grid.width + x
}

/** Every in-bounds neighbour of `cell`, walls or not. */
export function neighbours(grid: MazeGrid, cell: number): number[] {
  const found: number[] = []
  for (const direction of DIRECTIONS) {
    const next = step(grid, cell, direction)
    if (next >= 0) found.push(next)
  }
  return found
}

/** Knocks down the wall between two adjacent cells. */
export function carve(grid: MazeGrid, from: number, to: number) {
  for (const direction of DIRECTIONS) {
    if (step(grid, from, direction) !== to) continue
    grid.walls[from] &= ~direction.wall
    grid.walls[to] &= ~direction.opposite
    return
  }
  throw new Error(`carve: cells ${from} and ${to} are not adjacent`)
}

/** Writes the neighbours reachable from `cell` without crossing a wall into `out`; returns the count. */
export function openNeighbours(grid: MazeGrid, cell: number, out: number[]): number {
  let count = 0
  for (const direction of DIRECTIONS) {
    if (grid.walls[cell] & direction.wall) continue
    const next = step(grid, cell, direction)
    if (next >= 0) out[count++] = next
  }
  return count
}
