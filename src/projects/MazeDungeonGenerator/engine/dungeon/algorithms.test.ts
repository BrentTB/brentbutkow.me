import { describe, it, expect } from 'vitest'
import { DungeonAlgorithm, Tile } from '../../maze-dungeon.types'
import { seededRng } from '../../../../utils/rng'
import { drain } from '../stepper'
import { DUNGEON_BUILDERS } from './algorithms'
import { DungeonGrid, createDungeonGrid, floodFrom } from './grid'

const WIDTH = 48
const HEIGHT = 32

function build(algorithm: DungeonAlgorithm, seed: number, width = WIDTH, height = HEIGHT) {
  const grid = createDungeonGrid(width, height)
  const steps = drain(DUNGEON_BUILDERS[algorithm](grid, seededRng(seed)))
  return { grid, steps }
}

function openCells(grid: DungeonGrid): number[] {
  const open: number[] = []
  grid.tiles.forEach((tile, cell) => tile !== Tile.rock && open.push(cell))
  return open
}

describe.each(Object.values(DungeonAlgorithm))('%s', (algorithm) => {
  it('digs one connected dungeon: every open cell reachable from every other', () => {
    for (const seed of [1, 2, 3, 77]) {
      const { grid } = build(algorithm, seed)
      const open = openCells(grid)
      expect(open.length).toBeGreaterThan(0)
      expect(floodFrom(grid, open[0]).reached.length).toBe(open.length)
    }
  })

  it('keeps solid rock all the way round the edge', () => {
    const { grid } = build(algorithm, 4)
    for (let x = 0; x < WIDTH; x++) {
      expect(grid.tiles[x]).toBe(Tile.rock)
      expect(grid.tiles[(HEIGHT - 1) * WIDTH + x]).toBe(Tile.rock)
    }
    for (let y = 0; y < HEIGHT; y++) {
      expect(grid.tiles[y * WIDTH]).toBe(Tile.rock)
      expect(grid.tiles[y * WIDTH + WIDTH - 1]).toBe(Tile.rock)
    }
  })

  it('repeats exactly for the same seed and differs for another', () => {
    const a = build(algorithm, 42)
    const b = build(algorithm, 42)
    const c = build(algorithm, 43)
    expect(a.grid.tiles).toEqual(b.grid.tiles)
    expect(a.steps).toBe(b.steps)
    expect(a.grid.tiles).not.toEqual(c.grid.tiles)
  })

  it('opens a fair share of the map, neither a closet nor an open field', () => {
    const { grid } = build(algorithm, 9)
    const share = openCells(grid).length / grid.tiles.length
    expect(share).toBeGreaterThan(0.1)
    expect(share).toBeLessThan(0.7)
  })

  it('parks the cursor when done', () => {
    expect(build(algorithm, 5).grid.cursor).toBe(-1)
  })
})

describe('bsp', () => {
  it('marks corridors separately from rooms', () => {
    const { grid } = build(DungeonAlgorithm.bsp, 6)
    expect(grid.tiles.includes(Tile.floor)).toBe(true)
    expect(grid.tiles.includes(Tile.corridor)).toBe(true)
  })

  it('makes a single room on a map too small to cut', () => {
    const { grid } = build(DungeonAlgorithm.bsp, 1, 10, 10)
    expect(grid.tiles.includes(Tile.corridor)).toBe(false)
    expect(openCells(grid).length).toBeGreaterThan(0)
  })
})

describe('drunkard', () => {
  it('stops once it has dug out its share of the interior', () => {
    const { grid, steps } = build(DungeonAlgorithm.drunkard, 2)
    const interior = (WIDTH - 2) * (HEIGHT - 2)
    // One step per new cell, plus the first.
    expect(openCells(grid).length).toBe(Math.floor(interior * 0.4))
    expect(steps).toBe(openCells(grid).length)
  })
})
