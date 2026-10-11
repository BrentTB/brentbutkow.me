import { CellState, MazeAlgorithm } from '../../maze-dungeon.types'
import { Rng, pickOne, randomInt, shuffle } from '../../../../utils/rng'
import { StepGenerator } from '../stepper'
import { DIRECTIONS, MazeGrid, carve, neighbours, step } from './grid'

/**
 * Recursive backtracker (depth-first search): walk to a random unvisited neighbour until stuck, then back up.
 * Long winding corridors with few branches.
 */
function* backtracker(grid: MazeGrid, rng: Rng): StepGenerator {
  const first = randomInt(grid.walls.length, rng)
  const stack = [first]
  grid.state[first] = CellState.active
  grid.cursor = first
  yield

  while (stack.length > 0) {
    const current = stack[stack.length - 1]
    const next = pickOne(
      neighbours(grid, current).filter((cell) => grid.state[cell] === CellState.untouched),
      rng
    )
    if (next === undefined) {
      stack.pop()
      grid.state[current] = CellState.done
      grid.cursor = stack.length > 0 ? stack[stack.length - 1] : -1
    } else {
      carve(grid, current, next)
      grid.state[next] = CellState.active
      stack.push(next)
      grid.cursor = next
    }
    yield
  }
}

/**
 * Randomised Prim's: grow the maze one cell at a time from a frontier of cells touching it, picked at random.
 * Lots of short dead ends branching off everywhere.
 */
function* prim(grid: MazeGrid, rng: Rng): StepGenerator {
  const frontier: number[] = []
  const join = (cell: number) => {
    grid.state[cell] = CellState.done
    for (const next of neighbours(grid, cell)) {
      if (grid.state[next] !== CellState.untouched) continue
      grid.state[next] = CellState.frontier
      frontier.push(next)
    }
  }

  const first = randomInt(grid.walls.length, rng)
  join(first)
  grid.cursor = first
  yield

  while (frontier.length > 0) {
    // Swap-remove: order in the frontier means nothing, so there is no need to shift the array.
    const index = randomInt(frontier.length, rng)
    const cell = frontier[index]
    frontier[index] = frontier[frontier.length - 1]
    frontier.pop()

    const into = pickOne(
      neighbours(grid, cell).filter((next) => grid.state[next] === CellState.done),
      rng
    )
    if (into !== undefined) carve(grid, cell, into)
    join(cell)
    grid.cursor = cell
    yield
  }
  grid.cursor = -1
}

/**
 * Randomised Kruskal's: knock down walls in random order whenever the two sides are not yet connected.
 * Small islands appear all over the grid and merge into one.
 */
function* kruskal(grid: MazeGrid, rng: Rng): StepGenerator {
  const parent = Array.from({ length: grid.walls.length }, (_, cell) => cell)
  const root = (cell: number): number => {
    let found = cell
    while (parent[found] !== found) {
      parent[found] = parent[parent[found]]
      found = parent[found]
    }
    return found
  }

  // Each wall once: the east and south side of every cell.
  const edges: [number, number][] = []
  for (let cell = 0; cell < grid.walls.length; cell++) {
    for (const direction of [DIRECTIONS[1], DIRECTIONS[2]]) {
      const next = step(grid, cell, direction)
      if (next >= 0) edges.push([cell, next])
    }
  }
  shuffle(edges, rng)

  for (const [a, b] of edges) {
    const rootA = root(a)
    const rootB = root(b)
    if (rootA === rootB) continue
    parent[rootA] = rootB
    carve(grid, a, b)
    grid.state[a] = CellState.done
    grid.state[b] = CellState.done
    grid.cursor = b
    yield
  }
  grid.cursor = -1
}

/**
 * Wilson's: random walks from unvisited cells until they hit the maze, erasing any loops they make on the way.
 * Slow at first while the maze is tiny and hard to hit, then faster and faster. Every possible maze is
 * equally likely.
 */
function* wilson(grid: MazeGrid, rng: Rng): StepGenerator {
  const cellCount = grid.walls.length
  const order = shuffle(
    Array.from({ length: cellCount }, (_, cell) => cell),
    rng
  )
  const first = order[0]
  grid.state[first] = CellState.done
  grid.cursor = first
  yield

  // Where each cell sits in the current walk, or -1, so a loop can be cut back in one move.
  const positionInWalk = new Int32Array(cellCount).fill(-1)

  for (const begin of order) {
    if (grid.state[begin] === CellState.done) continue

    const walk = [begin]
    positionInWalk[begin] = 0
    grid.state[begin] = CellState.active
    grid.cursor = begin
    yield

    while (grid.state[walk[walk.length - 1]] !== CellState.done) {
      const here = walk[walk.length - 1]
      const next = pickOne(neighbours(grid, here), rng) ?? here
      grid.cursor = next

      if (grid.state[next] === CellState.done) {
        walk.push(next)
      } else if (positionInWalk[next] >= 0) {
        // A loop: drop everything after the first visit to `next`.
        while (walk[walk.length - 1] !== next) {
          const erased = walk[walk.length - 1]
          walk.pop()
          positionInWalk[erased] = -1
          grid.state[erased] = CellState.untouched
        }
      } else {
        positionInWalk[next] = walk.length
        walk.push(next)
        grid.state[next] = CellState.active
      }
      yield
    }

    for (let index = 0; index < walk.length - 1; index++) {
      carve(grid, walk[index], walk[index + 1])
      grid.state[walk[index]] = CellState.done
      positionInWalk[walk[index]] = -1
    }
    yield
  }
  grid.cursor = -1
}

export const MAZE_BUILDERS: Record<MazeAlgorithm, (grid: MazeGrid, rng: Rng) => StepGenerator> = {
  [MazeAlgorithm.backtracker]: backtracker,
  [MazeAlgorithm.prim]: prim,
  [MazeAlgorithm.kruskal]: kruskal,
  [MazeAlgorithm.wilson]: wilson,
}
