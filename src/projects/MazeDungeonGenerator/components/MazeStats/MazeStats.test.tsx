import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MazeAlgorithm, RunPhase } from '../../maze-dungeon.types'
import { createMazeRun } from '../../engine/maze/maze-run'
import { copy } from '../../data'
import { MazeStats } from './MazeStats'

function makeRun() {
  return createMazeRun({
    width: 5,
    height: 5,
    algorithm: MazeAlgorithm.kruskal,
    seed: 1,
    start: 0,
    goal: 24,
  })
}

afterEach(cleanup)

describe('MazeStats', () => {
  it('shows the phase and steps while building, with no path yet', () => {
    const run = makeRun()
    run.advance()
    render(<MazeStats run={run} />)

    expect(screen.getByText(copy.stats[RunPhase.building])).toBeTruthy()
    expect(screen.getByText(copy.stats.steps(1))).toBeTruthy()
    expect(screen.queryByText(/^path/)).toBeNull()
  })

  it('adds the path length once solved, and a race place when given one', () => {
    const run = makeRun()
    run.finish()
    render(<MazeStats run={run} place={1} />)

    expect(screen.getByText(copy.stats[RunPhase.done])).toBeTruthy()
    expect(screen.getByText(copy.stats.path(run.solution.path.length))).toBeTruthy()
    expect(screen.getByText(copy.race.finished(1))).toBeTruthy()
  })
})
