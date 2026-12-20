import { vi } from 'vitest'
import { GridPalette } from './overlay'

/** Records the calls drawing makes that this test cares about. */
export function fakeContext(width: number, height: number) {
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

/** Every colour named after its role, so a test can read which pass drew what. */
export const testPalette: GridPalette = {
  untouched: 'untouched',
  carved: 'carved',
  corridor: 'corridor',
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
