import { describe, it, expect } from 'vitest'
import { DIRECTIONS, Wall, carve, createMazeGrid, neighbours, openNeighbours, step } from './grid'

describe('maze grid', () => {
  it('starts with every wall standing', () => {
    const grid = createMazeGrid(3, 2)
    expect([...grid.walls].every((walls) => walls === 15)).toBe(true)
  })

  it('steps off the edge as -1', () => {
    const grid = createMazeGrid(3, 2)
    expect(step(grid, 0, DIRECTIONS[0])).toBe(-1)
    expect(step(grid, 2, DIRECTIONS[1])).toBe(-1)
    expect(step(grid, 0, DIRECTIONS[2])).toBe(3)
    expect(neighbours(grid, 0).sort()).toEqual([1, 3])
  })

  it('carves both sides of a shared wall', () => {
    const grid = createMazeGrid(3, 2)
    carve(grid, 1, 4)
    expect(grid.walls[1] & Wall.south).toBe(0)
    expect(grid.walls[4] & Wall.north).toBe(0)

    const out: number[] = []
    expect(openNeighbours(grid, 1, out)).toBe(1)
    expect(out[0]).toBe(4)
  })

  it('refuses to carve between cells that do not touch', () => {
    // Cell 2 is the end of row 0 and cell 3 the start of row 1: next to each other in memory only.
    expect(() => carve(createMazeGrid(3, 2), 2, 3)).toThrow()
  })
})
