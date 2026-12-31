import { describe, expect, it } from 'vitest'
import { addGrain, createGrid, EMPTY, rebuildGrid, SandGrid, SOLID, stepSand } from './sand-grid'

function seeded(seed = 7) {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

const grains = ({ cells, columns }: SandGrid) =>
  [...cells].flatMap((cell, at) =>
    cell === EMPTY || cell === SOLID ? [] : [{ x: at % columns, y: Math.floor(at / columns) }]
  )

const run = (grid: SandGrid, fluid: boolean, steps: number) => {
  const random = seeded()
  for (let i = 0; i < steps; i++) stepSand(grid, fluid, random)
}

// A line of two words with a gap of one cell between them, at x = 10.
const words = [
  { left: 0, top: 10, right: 10, bottom: 13 },
  { left: 11, top: 10, right: 20, bottom: 13 },
]
const page = () => rebuildGrid(createGrid(0, 0), 20, 30, words)

describe('stepSand', () => {
  it('piles dry sand up on a word', () => {
    const grid = page()
    addGrain(grid, 4, 0, seeded())
    run(grid, false, 100)
    expect(grains(grid)).toEqual([{ x: 4, y: 9 }])
  })

  it('runs fluid sand along a word, through the gap and to the bottom', () => {
    const grid = page()
    addGrain(grid, 4, 0, seeded())
    run(grid, true, 200)
    expect(grains(grid)).toEqual([{ x: 10, y: 29 }])
  })

  it.each([true, false])('never loses or adds a grain (fluid: %s)', (fluid) => {
    const grid = page()
    const random = seeded()
    for (let i = 0; i < 40; i++) {
      addGrain(grid, 3 + (i % 5), 0, random)
      stepSand(grid, fluid, random)
      stepSand(grid, fluid, random)
    }
    const poured = grains(grid).length
    expect(poured).toBeGreaterThan(20)
    run(grid, fluid, 400)
    expect(grains(grid)).toHaveLength(poured)
  })

  it('lets rows sleep once the sand has settled', () => {
    const grid = page()
    addGrain(grid, 4, 0, seeded())
    run(grid, true, 300)
    expect(grid.awake.slice(0, -1).every((steps) => steps === 0)).toBe(true)
  })
})

describe('rebuildGrid', () => {
  it('keeps the sand and moves the words', () => {
    const grid = page()
    addGrain(grid, 4, 2, seeded())
    const next = rebuildGrid(grid, 25, 40, [{ left: 0, top: 20, right: 5, bottom: 21 }])
    expect(grains(next)).toEqual([{ x: 4, y: 2 }])
    expect([...next.cells].filter((cell) => cell === SOLID)).toHaveLength(5)
  })

  it('leaves a gap open that is narrower than two cells', () => {
    const grid = rebuildGrid(createGrid(0, 0), 10, 1, [
      { left: 0, top: 0, right: 4.4, bottom: 1 },
      { left: 5.7, top: 0, right: 10, bottom: 1 },
    ])
    expect(grid.cells[4]).toBe(EMPTY)
    expect(grid.cells[5]).toBe(EMPTY)
  })
})
