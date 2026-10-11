import { describe, it, expect } from 'vitest'
import { CellState, MazeAlgorithm } from '../../maze-dungeon.types'
import { seededRng } from '../../../../utils/rng'
import { drain } from '../stepper'
import { MAZE_BUILDERS } from './algorithms'
import { DIRECTIONS, MazeGrid, createMazeGrid, openNeighbours } from './grid'

const WIDTH = 23
const HEIGHT = 17

function build(algorithm: MazeAlgorithm, seed: number, width = WIDTH, height = HEIGHT) {
  const grid = createMazeGrid(width, height)
  const steps = drain(MAZE_BUILDERS[algorithm](grid, seededRng(seed)))
  return { grid, steps }
}

/** Each open wall is counted from both sides, so halve the total. */
function passageCount(grid: MazeGrid): number {
  let open = 0
  for (let cell = 0; cell < grid.walls.length; cell++) {
    for (const direction of DIRECTIONS) if (!(grid.walls[cell] & direction.wall)) open++
  }
  return open / 2
}

function reachableFrom(grid: MazeGrid, start: number): number {
  const seen = new Uint8Array(grid.walls.length)
  const queue = [start]
  seen[start] = 1
  const scratch: number[] = []
  for (let head = 0; head < queue.length; head++) {
    const count = openNeighbours(grid, queue[head], scratch)
    for (let index = 0; index < count; index++) {
      if (seen[scratch[index]]) continue
      seen[scratch[index]] = 1
      queue.push(scratch[index])
    }
  }
  return queue.length
}

describe.each(Object.values(MazeAlgorithm))('%s', (algorithm) => {
  it('builds a perfect maze: every cell reachable, exactly one route between any two', () => {
    for (const seed of [1, 2, 99]) {
      const { grid } = build(algorithm, seed)
      const cells = WIDTH * HEIGHT

      expect(reachableFrom(grid, 0)).toBe(cells)
      // A connected graph with one edge fewer than its nodes is a tree: no loops, so one route.
      expect(passageCount(grid)).toBe(cells - 1)
    }
  })

  it('never opens a wall on the outer edge', () => {
    const { grid } = build(algorithm, 5)
    for (let x = 0; x < WIDTH; x++) {
      expect(grid.walls[x] & DIRECTIONS[0].wall).toBeTruthy()
      expect(grid.walls[(HEIGHT - 1) * WIDTH + x] & DIRECTIONS[2].wall).toBeTruthy()
    }
    for (let y = 0; y < HEIGHT; y++) {
      expect(grid.walls[y * WIDTH] & DIRECTIONS[3].wall).toBeTruthy()
      expect(grid.walls[y * WIDTH + WIDTH - 1] & DIRECTIONS[1].wall).toBeTruthy()
    }
  })

  it('repeats exactly for the same seed and differs for another', () => {
    const a = build(algorithm, 42)
    const b = build(algorithm, 42)
    const c = build(algorithm, 43)

    expect(a.grid.walls).toEqual(b.grid.walls)
    expect(a.steps).toBe(b.steps)
    expect(a.grid.walls).not.toEqual(c.grid.walls)
  })

  it('leaves every cell done and the cursor parked', () => {
    const { grid } = build(algorithm, 8)
    expect(grid.state.every((state) => state === CellState.done)).toBe(true)
    expect(grid.cursor).toBe(-1)
  })

  it('handles a one-cell and a one-row grid', () => {
    expect(passageCount(build(algorithm, 3, 1, 1).grid)).toBe(0)
    const row = build(algorithm, 3, 9, 1).grid
    expect(reachableFrom(row, 0)).toBe(9)
  })
})

describe('step counts', () => {
  it('match what each algorithm does per cell', () => {
    const cells = WIDTH * HEIGHT
    // One step to place the first cell, then one per push and one per pop.
    expect(build(MazeAlgorithm.backtracker, 1).steps).toBe(2 * cells)
    // One for the first cell, then one per frontier cell joined.
    expect(build(MazeAlgorithm.prim, 1).steps).toBe(cells)
    // One per wall knocked down.
    expect(build(MazeAlgorithm.kruskal, 1).steps).toBe(cells - 1)
    // Random walks wander, so Wilson's takes more steps than there are cells.
    expect(build(MazeAlgorithm.wilson, 1).steps).toBeGreaterThan(cells)
  })
})
