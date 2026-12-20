import { describe, it, expect, vi } from 'vitest'
import { RunPhase } from '../maze-dungeon.types'
import { StepGenerator } from './stepper'
import { createRun } from './run'

/** A 5x1 strip where every cell connects to the next. */
function strip(buildSteps: number, initialMarkers?: { start: number; goal: number }) {
  const grid = { width: 5, height: 1, cursor: 2 }
  function* build(): StepGenerator {
    for (let step = 0; step < buildSteps; step++) yield
  }
  const placeMarkers = vi.fn(() => ({ start: 0, goal: 4 }))
  const run = createRun({
    grid,
    build: build(),
    neighboursOf: (cell, out) => {
      let count = 0
      if (cell > 0) out[count++] = cell - 1
      if (cell < 4) out[count++] = cell + 1
      return count
    },
    initialMarkers,
    placeMarkers,
    canHold: (cell) => cell !== 2,
  })
  return { run, grid, placeMarkers }
}

describe('createRun', () => {
  it('places markers once the build is done when none were given', () => {
    const { run, placeMarkers } = strip(3)
    run.advance()
    expect(run.start).toBe(-1)
    expect(placeMarkers).not.toHaveBeenCalled()

    run.finish()
    expect(placeMarkers).toHaveBeenCalledOnce()
    expect(run.solution.path).toEqual([0, 1, 2, 3, 4])
  })

  it('shows markers given up front from the first step, and never asks for more', () => {
    const { run, placeMarkers } = strip(3, { start: 1, goal: 3 })
    expect(run.start).toBe(1)
    run.finish()
    expect(placeMarkers).not.toHaveBeenCalled()
    expect(run.solution.path).toEqual([1, 2, 3])
  })

  it('counts build and solve steps separately, and parks the cursor after the build', () => {
    const { run, grid } = strip(4)
    run.finish()
    expect(run.buildSteps).toBe(4)
    expect(run.steps).toBeGreaterThan(4)
    expect(grid.cursor).toBe(-1)
    expect(run.phase).toBe(RunPhase.done)
  })

  it('refuses a marker on a cell it cannot hold, or both markers on one cell', () => {
    const { run } = strip(1, { start: 0, goal: 4 })
    run.finish()
    expect(run.moveMarkers(2, 4)).toBe(false)
    expect(run.moveMarkers(3, 3)).toBe(false)
    expect(run.moveMarkers(1, 4)).toBe(true)
    expect(run.solution.path).toEqual([1, 2, 3, 4])
  })
})
