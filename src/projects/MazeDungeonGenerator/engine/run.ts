import { GridDimensions, RunPhase } from '../maze-dungeon.types'
import { StepGenerator, drain } from './stepper'
import { NeighbourReader, Solution, createSolution, floodSolve } from './solve'

type Markers = { start: number; goal: number }

export type RunOptions<G extends GridDimensions & { cursor: number }> = {
  grid: G
  build: StepGenerator
  neighboursOf: NeighbourReader
  /** Markers known before anything is built (a maze's corners), so they show and can move during the build. */
  initialMarkers?: Markers
  /** Where the markers go when none were given up front. Called once the build is done, to see what was built. */
  placeMarkers(): Markers
  /** Whether a marker may stand on `cell`. A maze allows any cell; a dungeon only floor. */
  canHold(cell: number): boolean
}

/** One grid from blank to solved: the build steps, then the solver's, in a single stream. */
export type Run<G extends GridDimensions> = {
  readonly grid: G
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
  /**
   * Moves the markers, unless either would land somewhere it cannot stand. A finished grid re-solves
   * instantly; one still building solves the new pair later. Returns whether the move was taken.
   */
  moveMarkers(start: number, goal: number): boolean
}

export function createRun<G extends GridDimensions & { cursor: number }>(
  options: RunOptions<G>
): Run<G> {
  const { grid, build, neighboursOf, canHold } = options
  const cellCount = grid.width * grid.height

  let phase: RunPhase = RunPhase.building
  let solution = createSolution(cellCount)
  let solver: StepGenerator | null = null
  let markers: Markers | null = options.initialMarkers ?? null
  let buildSteps = 0
  let solveSteps = 0

  const beginSolving = (at: Markers) => {
    phase = RunPhase.solving
    solution = createSolution(cellCount)
    solver = floodSolve(solution, at.start, at.goal, neighboursOf)
  }

  const run: Run<G> = {
    grid,
    get solution() {
      return solution
    },
    get phase() {
      return phase
    },
    /** -1 until the markers have somewhere to stand. */
    get start() {
      return markers?.start ?? -1
    },
    get goal() {
      return markers?.goal ?? -1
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
        markers ??= options.placeMarkers()
        beginSolving(markers)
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
    moveMarkers(start, goal) {
      if (start === goal || !canHold(start) || !canHold(goal)) return false
      markers = { start, goal }
      if (phase === RunPhase.building) return true
      beginSolving(markers)
      if (solver) drain(solver)
      phase = RunPhase.done
      return true
    },
  }
  return run
}
