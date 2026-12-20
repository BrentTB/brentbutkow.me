import { describe, it, expect } from 'vitest'
import { MazeAlgorithm } from '../maze-dungeon.types'
import { createMazeRun } from '../engine/maze/maze-run'
import { fakeContext, testPalette as palette } from './test-canvas'
import { drawMaze } from './maze-renderer'

describe('drawMaze', () => {
  it('draws the solved path, both markers, and both wall passes', () => {
    const run = createMazeRun({
      width: 6,
      height: 4,
      algorithm: MazeAlgorithm.prim,
      seed: 3,
      start: 0,
      goal: 23,
    })
    run.finish()
    const { context, calls } = fakeContext(120, 80)

    drawMaze(context, run, palette)

    expect(calls.strokes).toEqual(['faint', 'wall', 'path'])
    expect(calls.arc).toBe(2)
    // At least one segment per step along the path.
    expect(calls.lineTo).toBeGreaterThanOrEqual(run.solution.path.length - 1)
  })

  it('leaves the path out until there is one', () => {
    const run = createMazeRun({
      width: 6,
      height: 4,
      algorithm: MazeAlgorithm.prim,
      seed: 3,
      start: 0,
      goal: 23,
    })
    const { context, calls } = fakeContext(120, 80)

    drawMaze(context, run, palette)

    expect(calls.strokes).toEqual(['faint', 'wall'])
  })
})
