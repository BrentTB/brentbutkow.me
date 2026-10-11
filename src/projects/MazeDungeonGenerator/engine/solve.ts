import { StepGenerator } from './stepper'

/** Writes the cells reachable in one move from `cell` into `out` and returns how many there are. */
export type NeighbourReader = (cell: number, out: number[]) => number

export type Solution = {
  /** Moves from the start per cell, or -1 where the flood has not reached. */
  distance: Int32Array
  /** The furthest distance reached so far, for scaling the flood's colours. */
  reach: number
  /** Start to goal inclusive once the goal is found; empty until then, or if it cannot be reached. */
  path: number[]
}

export function createSolution(cellCount: number): Solution {
  return { distance: new Int32Array(cellCount).fill(-1), reach: 0, path: [] }
}

/**
 * Breadth-first flood fill from `start`, one ring of cells per step, stopping at the ring that reaches
 * `goal`. Breadth-first means the first path found is a shortest one. The path is traced back on the
 * last step.
 */
export function* floodSolve(
  solution: Solution,
  start: number,
  goal: number,
  neighboursOf: NeighbourReader
): StepGenerator {
  const { distance } = solution
  const cameFrom = new Int32Array(distance.length).fill(-1)
  const scratch: number[] = []
  let ring = [start]
  distance[start] = 0
  solution.reach = 0
  yield

  while (ring.length > 0 && distance[goal] < 0) {
    const nextRing: number[] = []
    for (const cell of ring) {
      const count = neighboursOf(cell, scratch)
      for (let index = 0; index < count; index++) {
        const next = scratch[index]
        if (distance[next] >= 0) continue
        distance[next] = distance[cell] + 1
        cameFrom[next] = cell
        nextRing.push(next)
      }
    }
    ring = nextRing
    if (ring.length > 0) solution.reach = distance[ring[0]]
    yield
  }

  if (distance[goal] < 0) return
  const path = [goal]
  while (path[path.length - 1] !== start) path.push(cameFrom[path[path.length - 1]])
  solution.path = path.reverse()
  yield
}
