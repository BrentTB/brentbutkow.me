import { describe, it, expect } from 'vitest'
import { advance, drain } from './stepper'
import { createSolution, floodSolve } from './solve'

/** An open grid with every move allowed, so distances are plain Manhattan distances. */
function openGrid(width: number, height: number, blocked: ReadonlySet<number> = new Set()) {
  return (cell: number, out: number[]) => {
    const x = cell % width
    const y = Math.floor(cell / width)
    let count = 0
    const tryCell = (nx: number, ny: number) => {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) return
      const next = ny * width + nx
      if (!blocked.has(next)) out[count++] = next
    }
    tryCell(x, y - 1)
    tryCell(x + 1, y)
    tryCell(x, y + 1)
    tryCell(x - 1, y)
    return count
  }
}

describe('floodSolve', () => {
  it('finds a shortest path, start to goal inclusive', () => {
    const solution = createSolution(5 * 4)
    drain(floodSolve(solution, 0, 19, openGrid(5, 4)))

    expect(solution.path[0]).toBe(0)
    expect(solution.path[solution.path.length - 1]).toBe(19)
    // Manhattan distance from (0,0) to (4,3) is 7 moves, so 8 cells.
    expect(solution.path).toHaveLength(8)
    expect(solution.distance[19]).toBe(7)
  })

  it('grows one ring per step and stops at the ring holding the goal', () => {
    const solution = createSolution(10 * 1)
    const steps = floodSolve(solution, 0, 4, openGrid(10, 1))

    advance(steps, 1)
    expect(solution.reach).toBe(0)
    advance(steps, 2)
    expect(solution.reach).toBe(2)

    drain(steps)
    expect(solution.reach).toBe(4)
    // Nothing past the goal's ring is ever flooded.
    expect(solution.distance[5]).toBe(-1)
  })

  it('goes round a wall', () => {
    // A 3x3 grid with the middle column blocked except at the bottom.
    const solution = createSolution(9)
    drain(floodSolve(solution, 0, 2, openGrid(3, 3, new Set([1, 4]))))
    expect(solution.path).toEqual([0, 3, 6, 7, 8, 5, 2])
  })

  it('leaves the path empty when the goal is walled off', () => {
    const solution = createSolution(9)
    drain(floodSolve(solution, 0, 2, openGrid(3, 3, new Set([1, 4, 7]))))
    expect(solution.path).toEqual([])
    expect(solution.distance[2]).toBe(-1)
  })

  it('solves start equal to goal as a one-cell path', () => {
    const solution = createSolution(4)
    drain(floodSolve(solution, 3, 3, openGrid(2, 2)))
    expect(solution.path).toEqual([3])
  })
})
