import { MazeAlgorithm, RunPhase } from '../../maze-dungeon.types'
import { seededRng } from '../../../../utils/rng'
import { StepGenerator, drain } from '../stepper'
import { Solution, createSolution, floodSolve } from '../solve'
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

/** One maze from blank grid to solved: the build steps, then the solver's, in a single stream. */
export type MazeRun = {
  readonly grid: MazeGrid
  readonly algorithm: MazeAlgorithm
  readonly solution: Solution
  readonly phase: RunPhase
  readonly start: number
  readonly goal: number
  /** Steps taken by the build alone. */
  readonly buildSteps: number
  /** Every step taken so far, build and solve together. */
  readonly steps: number
  /** Takes one step; returns false once there is nothing left to do. */
  advance(): boolean
  /** Runs everything that is left at once. */
  finish(): void
  /** Moves the markers. A finished maze re-solves instantly; one still building solves the new pair later. */
  moveMarkers(start: number, goal: number): void
}

export function createMazeRun(options: MazeRunOptions): MazeRun {
  const grid = createMazeGrid(options.width, options.height)
  const build = MAZE_BUILDERS[options.algorithm](grid, seededRng(options.seed))
  const neighboursOf = (cell: number, out: number[]) => openNeighbours(grid, cell, out)

  let phase: RunPhase = RunPhase.building
  let solution = createSolution(grid.walls.length)
  let solver: StepGenerator | null = null
  let start = options.start
  let goal = options.goal
  let buildSteps = 0
  let solveSteps = 0

  const beginSolving = () => {
    phase = RunPhase.solving
    solution = createSolution(grid.walls.length)
    solver = floodSolve(solution, start, goal, neighboursOf)
  }

  const run: MazeRun = {
    grid,
    algorithm: options.algorithm,
    get solution() {
      return solution
    },
    get phase() {
      return phase
    },
    get start() {
      return start
    },
    get goal() {
      return goal
    },
    get buildSteps() {
      return buildSteps
    },
    get steps() {
      return buildSteps + solveSteps
    },
    advance() {
      if (phase === RunPhase.building) {
        if (!build.next().done) {
          buildSteps++
          return true
        }
        grid.cursor = -1
        beginSolving()
      }
      if (phase === RunPhase.solving && solver && !solver.next().done) {
        solveSteps++
        return true
      }
      phase = RunPhase.done
      return false
    },
    finish() {
      while (run.advance()) {
        // Every step happens; there is just nothing to draw in between.
      }
    },
    moveMarkers(nextStart, nextGoal) {
      start = nextStart
      goal = nextGoal
      if (phase === RunPhase.building) return
      beginSolving()
      if (solver) drain(solver)
      phase = RunPhase.done
    },
  }
  return run
}
