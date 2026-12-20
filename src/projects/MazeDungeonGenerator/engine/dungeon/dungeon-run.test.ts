import { describe, it, expect } from 'vitest'
import { DungeonAlgorithm, Mode, RunPhase, Tile } from '../../maze-dungeon.types'
import { createDungeonRun } from './dungeon-run'
import { floodFrom } from './grid'

function makeRun(algorithm: DungeonAlgorithm = DungeonAlgorithm.caves) {
  return createDungeonRun({ width: 40, height: 26, algorithm, seed: 11 })
}

describe('createDungeonRun', () => {
  it('has no markers until the dungeon exists', () => {
    const run = makeRun()
    run.advance()
    expect(run.start).toBe(-1)
    expect(run.goal).toBe(-1)
  })

  it('places the entrance and exit far apart on open ground, then solves between them', () => {
    const run = makeRun()
    run.finish()

    expect(run.mode).toBe(Mode.dungeon)
    expect(run.phase).toBe(RunPhase.done)
    expect(run.grid.tiles[run.start]).not.toBe(Tile.rock)
    expect(run.grid.tiles[run.goal]).not.toBe(Tile.rock)
    expect(run.solution.path[0]).toBe(run.start)
    expect(run.solution.path[run.solution.path.length - 1]).toBe(run.goal)

    // The exit is the furthest cell from the entrance.
    const { distance } = floodFrom(run.grid, run.start)
    expect(distance[run.goal]).toBe(Math.max(...distance))
  })

  it('refuses to put a marker on rock, or both on one cell', () => {
    const run = makeRun(DungeonAlgorithm.bsp)
    run.finish()
    const rock = run.grid.tiles.indexOf(Tile.rock)
    const { start, goal } = run

    expect(run.moveMarkers(rock, goal)).toBe(false)
    expect(run.moveMarkers(goal, goal)).toBe(false)
    expect(run.start).toBe(start)
    expect(run.goal).toBe(goal)
  })

  it('re-solves when a marker moves to other open ground', () => {
    const run = makeRun(DungeonAlgorithm.drunkard)
    run.finish()
    const other = run.solution.path[1]

    expect(run.moveMarkers(other, run.goal)).toBe(true)
    expect(run.solution.path[0]).toBe(other)
  })
})
