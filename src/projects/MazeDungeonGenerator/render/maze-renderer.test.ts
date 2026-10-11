import { describe, it, expect, vi } from 'vitest'
import { MazeAlgorithm } from '../maze-dungeon.types'
import { createMazeGrid } from '../engine/maze/grid'
import { createMazeRun } from '../engine/maze/maze-run'
import { MazePalette, cellAtPoint, drawMaze, readPalette } from './maze-renderer'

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

/** Records the calls drawing makes that this test cares about. */
function fakeContext(width: number, height: number) {
  const calls = { lineTo: 0, arc: 0, strokes: [] as string[] }
  const context = {
    canvas: { width, height },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: () => calls.lineTo++,
    arc: () => calls.arc++,
    fill: vi.fn(),
    stroke() {
      calls.strokes.push(context.strokeStyle)
    },
  }
  return { context: context as unknown as CanvasRenderingContext2D, calls }
}

const palette: MazePalette = {
  untouched: 'untouched',
  carved: 'carved',
  frontier: 'frontier',
  active: 'active',
  cursor: 'cursor',
  wall: 'wall',
  faintWall: 'faint',
  path: 'path',
  start: 'start',
  goal: 'goal',
  flood: ['near', 'far'],
}

describe('drawMaze', () => {
  it('draws the solved path, both markers, and both wall passes', () => {
    const run = createMazeRun({
      width: 6,
      height: 4,
      algorithm: MazeAlgorithm.prim,
      seed: 3,
      start: 0,
      goal: 23,
    })
    run.finish()
    const { context, calls } = fakeContext(120, 80)

    drawMaze(context, run, palette)

    expect(calls.strokes).toEqual(['faint', 'wall', 'path'])
    expect(calls.arc).toBe(2)
    // At least one segment per step along the path.
    expect(calls.lineTo).toBeGreaterThanOrEqual(run.solution.path.length - 1)
  })

  it('leaves the path out until there is one', () => {
    const run = createMazeRun({
      width: 6,
      height: 4,
      algorithm: MazeAlgorithm.prim,
      seed: 3,
      start: 0,
      goal: 23,
    })
    const { context, calls } = fakeContext(120, 80)

    drawMaze(context, run, palette)

    expect(calls.strokes).toEqual(['faint', 'wall'])
  })
})
