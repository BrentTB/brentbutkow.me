import { GridDimensions, MazeAlgorithm, MazeSize, MazeView } from './maze-dungeon.types'
import type { TransportSpeed } from '../../components/inputs/Transport/Transport'

export const MAZE_SIZES: Record<MazeSize, GridDimensions & { label: string }> = {
  [MazeSize.small]: { width: 18, height: 12, label: 'Small' },
  [MazeSize.medium]: { width: 36, height: 24, label: 'Medium' },
  [MazeSize.large]: { width: 60, height: 40, label: 'Large' },
}

/**
 * Steps per second at 1x for each size. Bigger mazes run faster so a build takes roughly the same time at any
 * size: about ten seconds for the backtracker, which takes two steps per cell.
 */
export const STEPS_PER_SECOND: Record<MazeSize, number> = {
  [MazeSize.small]: 45,
  [MazeSize.medium]: 170,
  [MazeSize.large]: 480,
}

export const SPEEDS: readonly TransportSpeed[] = [
  { label: '0.5×', rate: 0.5 },
  { label: '1×', rate: 1 },
  { label: '4×', rate: 4 },
  { label: '16×', rate: 16 },
]
export const DEFAULT_SPEED = 1

/** A frame that arrives late (a background tab) catches up by at most this many seconds of steps. */
export const MAX_CATCH_UP_SECONDS = 0.1

/** How big one cell is in a saved PNG, in pixels. */
export const EXPORT_CELL_PIXELS = 20

/** How often the step counters under each maze refresh while it runs, in ms. */
export const STATS_INTERVAL = 100

export const DEFAULTS = {
  algorithm: MazeAlgorithm.backtracker,
  size: MazeSize.medium,
  view: MazeView.single,
} as const

/** The order algorithms appear in, in the picker and in the race. */
export const ALGORITHM_ORDER: readonly MazeAlgorithm[] = [
  MazeAlgorithm.backtracker,
  MazeAlgorithm.prim,
  MazeAlgorithm.kruskal,
  MazeAlgorithm.wilson,
]

export const ALGORITHMS: Record<MazeAlgorithm, { name: string; short: string; blurb: string }> = {
  [MazeAlgorithm.backtracker]: {
    name: 'Recursive backtracker',
    short: 'Backtracker',
    blurb:
      'Wanders off in one direction until it runs into a dead end, then backs up and tries again. You get long, winding corridors.',
  },
  [MazeAlgorithm.prim]: {
    name: "Prim's",
    short: "Prim's",
    blurb:
      'Grows outwards from a single cell, adding a random neighbour each time. You get lots of short, spiky dead ends.',
  },
  [MazeAlgorithm.kruskal]: {
    name: "Kruskal's",
    short: "Kruskal's",
    blurb:
      'Knocks down walls at random all over the grid, as long as it never makes a loop. Little islands appear everywhere and slowly join up.',
  },
  [MazeAlgorithm.wilson]: {
    name: "Wilson's",
    short: "Wilson's",
    blurb:
      'Takes random walks until it bumps into the maze, rubbing out any loops along the way. Painfully slow to start, then it suddenly takes off.',
  },
}

export const SHARE_KEYS = { algorithm: 'a', size: 'z', view: 'v', seed: 's' } as const
export const SHARE_NOTE_LINGER = 6000
/** Seeds are 32-bit, which is at most seven characters in base 36. */
export const SEED_MAX_CHARS = 7

export const copy = {
  title: 'Maze & Dungeon Generator',
  tagline:
    'Pick an algorithm and watch it build a maze one wall at a time, then see the shortest way through it light up.',
  taglineFun:
    'Four algorithms with no idea where the exit is. Watch them build their mazes and then try to get back out.',
  canvasLabel: 'Maze. Drag the start or end marker to move it.',
  viewLabel: 'View',
  views: { [MazeView.single]: 'One maze', [MazeView.race]: 'Race' },
  algorithmLabel: 'Algorithm',
  sizeLabel: 'Size',
  stepLabel: 'Step once',
  finish: 'Skip to the end',
  regenerate: 'New maze',
  export: 'Save PNG',
  fullscreen: { enter: 'Full screen', exit: 'Exit full screen' },
  hint: 'Drag the gold or green dot to move the start or the end.',
  stats: {
    building: 'Building',
    solving: 'Solving',
    done: 'Solved',
    steps: (count: number) => `${count.toLocaleString()} steps`,
    path: (cells: number) => `path ${cells.toLocaleString()} cells`,
  },
  race: {
    finished: (place: number) => ['1st', '2nd', '3rd', '4th'][place] ?? `${place + 1}th`,
  },
  share: {
    button: 'Share',
    title: 'Copy a link to this maze',
    copied: 'Link copied. Anyone who opens it gets this exact maze.',
    inBar: 'Copy the link from the address bar. This browser would not let the page do it.',
    loaded: 'Loaded the maze from your link.',
  },
} as const
