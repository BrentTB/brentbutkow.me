import { MazeAlgorithm, Mode } from '../../maze-dungeon.types'
import { seededRng } from '../../../../utils/rng'
import { Run, createRun } from '../run'
import { MAZE_BUILDERS } from './algorithms'
import { MazeGrid, createMazeGrid, openNeighbours } from './grid'

export type MazeRunOptions = {
  width: number
  height: number
  algorithm: MazeAlgorithm
  seed: number
  start: number
  goal: number
}

export type MazeRun = Run<MazeGrid> & {
  readonly mode: typeof Mode.maze
  readonly algorithm: MazeAlgorithm
}

export function createMazeRun(options: MazeRunOptions): MazeRun {
  const grid = createMazeGrid(options.width, options.height)
  const markers = { start: options.start, goal: options.goal }
  const run = createRun({
    grid,
    build: MAZE_BUILDERS[options.algorithm](grid, seededRng(options.seed)),
    neighboursOf: (cell, out) => openNeighbours(grid, cell, out),
    initialMarkers: markers,
    placeMarkers: () => markers,
    // Every cell of a perfect maze is reachable, so a marker can stand anywhere.
    canHold: (cell) => cell >= 0 && cell < grid.walls.length,
  })
  // Assigned onto the run rather than spread, which would freeze its getters at their current values.
  return Object.assign(run, { mode: Mode.maze, algorithm: options.algorithm })
}
