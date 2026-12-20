import { describe, it, expect } from 'vitest'
import { createMazeGrid } from '../engine/maze/grid'
import { cellAtPoint, floodShade, readPalette } from './overlay'

describe('cellAtPoint', () => {
  // A 10x5 grid in a 200x200 canvas: 20px cells, letterboxed with 50px bands above and below.
  const grid = createMazeGrid(10, 5)

  it('maps through the letterbox bands', () => {
    expect(cellAtPoint(1, 51, 200, 200, grid)).toBe(0)
    expect(cellAtPoint(199, 149, 200, 200, grid)).toBe(49)
    expect(cellAtPoint(45, 75, 200, 200, grid)).toBe(12)
  })

  it('is -1 in the bands and off the canvas', () => {
    expect(cellAtPoint(100, 20, 200, 200, grid)).toBe(-1)
    expect(cellAtPoint(100, 180, 200, 200, grid)).toBe(-1)
    expect(cellAtPoint(-1, 100, 200, 200, grid)).toBe(-1)
  })
})

describe('readPalette', () => {
  it('fades the flood from strongest at the start to faintest at the edge', () => {
    document.documentElement.style.setProperty('--accent-rgb', '1, 2, 3')
    const { flood } = readPalette(document.documentElement)
    const alpha = (colour: string) => Number(/, ([\d.]+)\)$/.exec(colour)?.[1])

    expect(flood.length).toBeGreaterThan(1)
    expect(flood[0].startsWith('rgba(1, 2, 3,')).toBe(true)
    expect(alpha(flood[0])).toBeGreaterThan(alpha(flood[flood.length - 1]))
  })
})

describe('floodShade', () => {
  it('runs from the first shade at the start to the last at the edge of the flood', () => {
    const { flood } = readPalette(document.documentElement)
    expect(floodShade(0, 10)).toBe(0)
    expect(floodShade(10, 10)).toBe(flood.length - 1)
    expect(floodShade(5, 0)).toBe(flood.length - 1)
  })
})
