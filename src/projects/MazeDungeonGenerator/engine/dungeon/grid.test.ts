import { describe, it, expect } from 'vitest'
import { Tile } from '../../maze-dungeon.types'
import { createDungeonGrid, farthestPair, floodFrom, isOpen, openNeighbours } from './grid'

/** A 7x3 grid with an open corridor along the middle row, from x=1 to x=5. */
function corridor() {
  const grid = createDungeonGrid(7, 3)
  for (let x = 1; x <= 5; x++) grid.tiles[7 + x] = Tile.floor
  return grid
}

describe('dungeon grid', () => {
  it('starts as solid rock', () => {
    const grid = createDungeonGrid(4, 3)
    expect(grid.tiles.every((tile) => tile === Tile.rock)).toBe(true)
    expect(isOpen(grid, 0)).toBe(false)
  })

  it('treats room floor and corridor as open, and nothing off the grid', () => {
    const grid = corridor()
    grid.tiles[9] = Tile.corridor
    expect(isOpen(grid, 8)).toBe(true)
    expect(isOpen(grid, 9)).toBe(true)
    expect(isOpen(grid, -1)).toBe(false)
    expect(isOpen(grid, 999)).toBe(false)
  })

  it('reads open neighbours without wrapping round the row ends', () => {
    const grid = createDungeonGrid(3, 3)
    grid.tiles.fill(Tile.floor)
    const out: number[] = []
    // Cell 3 is the start of row 1: cell 2, at the end of row 0, sits next to it in memory only.
    expect(openNeighbours(grid, 3, out)).toBe(3)
    expect(out.slice(0, 3).sort((a, b) => a - b)).toEqual([0, 4, 6])
  })

  it('floods outwards with distances in moves', () => {
    const { reached, distance } = floodFrom(corridor(), 8)
    expect(reached).toHaveLength(5)
    expect(distance[12]).toBe(4)
    expect(distance[0]).toBe(-1)
  })

  it('puts the entrance and exit at the two ends of a corridor', () => {
    const { start, goal } = farthestPair(corridor())
    expect([start, goal].sort((a, b) => a - b)).toEqual([8, 12])
  })

  it('has no pair to offer in solid rock', () => {
    expect(farthestPair(createDungeonGrid(3, 3))).toEqual({ start: -1, goal: -1 })
  })
})
