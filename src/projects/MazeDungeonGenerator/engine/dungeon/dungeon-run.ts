import { DungeonAlgorithm, Mode } from '../../maze-dungeon.types'
import { seededRng } from '../../../../utils/rng'
import { Run, createRun } from '../run'
import { DUNGEON_BUILDERS } from './algorithms'
import { DungeonGrid, createDungeonGrid, farthestPair, isOpen, openNeighbours } from './grid'

export type DungeonRunOptions = {
  width: number
  height: number
  algorithm: DungeonAlgorithm
  seed: number
}

export type DungeonRun = Run<DungeonGrid> & {
  readonly mode: typeof Mode.dungeon
  readonly algorithm: DungeonAlgorithm
}

/** A dungeon from solid rock to solved: the entrance and exit go as far apart as the map allows. */
export function createDungeonRun(options: DungeonRunOptions): DungeonRun {
  const grid = createDungeonGrid(options.width, options.height)
  const run = createRun({
    grid,
    build: DUNGEON_BUILDERS[options.algorithm](grid, seededRng(options.seed)),
    neighboursOf: (cell, out) => openNeighbours(grid, cell, out),
    placeMarkers: () => farthestPair(grid),
    canHold: (cell) => isOpen(grid, cell),
  })
  return Object.assign(run, { mode: Mode.dungeon, algorithm: options.algorithm })
}
