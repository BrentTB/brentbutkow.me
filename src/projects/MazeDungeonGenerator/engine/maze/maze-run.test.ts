import { describe, it, expect } from 'vitest'
import { MazeAlgorithm, Mode, RunPhase } from '../../maze-dungeon.types'
import { createMazeRun } from './maze-run'

const WIDTH = 12
const HEIGHT = 8
const LAST = WIDTH * HEIGHT - 1

function makeRun(algorithm: MazeAlgorithm = MazeAlgorithm.backtracker) {
  return createMazeRun({ width: WIDTH, height: HEIGHT, algorithm, seed: 7, start: 0, goal: LAST })
}

describe('createMazeRun', () => {
  it('builds, then solves, then stops', () => {
    const run = makeRun()
    expect(run.phase).toBe(RunPhase.building)

    while (run.phase === RunPhase.building) run.advance()
    expect(run.phase).toBe(RunPhase.solving)
    expect(run.buildSteps).toBe(2 * WIDTH * HEIGHT)
    expect(run.solution.path).toEqual([])

    run.finish()
    expect(run.phase).toBe(RunPhase.done)
    expect(run.solution.path[0]).toBe(0)
    expect(run.solution.path[run.solution.path.length - 1]).toBe(LAST)
    expect(run.advance()).toBe(false)
  })

  it('re-solves a finished maze instantly when a marker moves', () => {
    const run = makeRun()
    run.finish()

    run.moveMarkers(5, 40)

    expect(run.phase).toBe(RunPhase.done)
    expect(run.solution.path[0]).toBe(5)
    expect(run.solution.path[run.solution.path.length - 1]).toBe(40)
  })

  it('solves the moved markers once a maze that was still building finishes', () => {
    const run = makeRun()
    run.advance()
    run.moveMarkers(3, 50)

    expect(run.phase).toBe(RunPhase.building)
    run.finish()
    expect(run.solution.path[0]).toBe(3)
    expect(run.solution.path[run.solution.path.length - 1]).toBe(50)
  })

  it('gives every algorithm the same seed independently', () => {
    const a = makeRun(MazeAlgorithm.prim)
    const b = makeRun(MazeAlgorithm.prim)
    a.finish()
    b.finish()
    expect(a.grid.walls).toEqual(b.grid.walls)
    expect(a.solution.path).toEqual(b.solution.path)
  })

  it('tags itself as a maze with its algorithm, so the page knows how to draw it', () => {
    const run = makeRun(MazeAlgorithm.wilson)
    expect(run.mode).toBe(Mode.maze)
    expect(run.algorithm).toBe(MazeAlgorithm.wilson)
  })

  it('refuses to stack both markers on one cell or put one off the grid', () => {
    const run = makeRun()
    run.finish()

    expect(run.moveMarkers(7, 7)).toBe(false)
    expect(run.moveMarkers(-1, LAST)).toBe(false)
    expect(run.moveMarkers(0, LAST + 1)).toBe(false)
    expect(run.start).toBe(0)
    expect(run.goal).toBe(LAST)
  })
})
