import {
  DungeonAlgorithm,
  GridDimensions,
  GridSize,
  MazeAlgorithm,
  MazeView,
  Mode,
} from './maze-dungeon.types'
import type { TransportSpeed } from '../../components/inputs/Transport/Transport'

export const SIZE_LABELS: Record<GridSize, string> = {
  [GridSize.small]: 'Small',
  [GridSize.medium]: 'Medium',
  [GridSize.large]: 'Large',
}

/** Grid sizes per mode. A dungeon needs more cells than a maze: a room is several cells across. */
export const GRID_SIZES: Record<Mode, Record<GridSize, GridDimensions>> = {
  [Mode.maze]: {
    [GridSize.small]: { width: 18, height: 12 },
    [GridSize.medium]: { width: 36, height: 24 },
    [GridSize.large]: { width: 60, height: 40 },
  },
  [Mode.dungeon]: {
    [GridSize.small]: { width: 40, height: 26 },
    [GridSize.medium]: { width: 64, height: 42 },
    [GridSize.large]: { width: 96, height: 64 },
  },
}

/**
 * Steps per second at 1x. Bigger grids run faster so a build takes roughly the same time at any size: about
 * ten seconds for the maze backtracker (two steps per cell), and about six for a BSP dungeon or caves. The
 * drunkard takes three or four times that, which is the point of watching it.
 */
export const STEPS_PER_SECOND: Record<Mode, Record<GridSize, number>> = {
  [Mode.maze]: { [GridSize.small]: 45, [GridSize.medium]: 170, [GridSize.large]: 480 },
  [Mode.dungeon]: { [GridSize.small]: 20, [GridSize.medium]: 45, [GridSize.large]: 100 },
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

/** How big one cell is in a saved PNG, in pixels, per mode: dungeon cells are smaller to keep files sane. */
export const EXPORT_CELL_PIXELS: Record<Mode, number> = { [Mode.maze]: 20, [Mode.dungeon]: 12 }

/** How often the step counters under each grid refresh while it runs, in ms. */
export const STATS_INTERVAL = 100

export const DEFAULTS = {
  mode: Mode.maze,
  algorithm: MazeAlgorithm.backtracker,
  dungeonAlgorithm: DungeonAlgorithm.bsp,
  size: GridSize.medium,
  view: MazeView.single,
} as const

type AlgorithmCopy = { name: string; short: string; blurb: string }

/** The order maze algorithms appear in, in the picker and in the race. */
export const MAZE_ALGORITHM_ORDER: readonly MazeAlgorithm[] = [
  MazeAlgorithm.backtracker,
  MazeAlgorithm.prim,
  MazeAlgorithm.kruskal,
  MazeAlgorithm.wilson,
]

export const MAZE_ALGORITHMS: Record<MazeAlgorithm, AlgorithmCopy> = {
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

export const DUNGEON_ALGORITHM_ORDER: readonly DungeonAlgorithm[] = [
  DungeonAlgorithm.bsp,
  DungeonAlgorithm.caves,
  DungeonAlgorithm.drunkard,
]

export const DUNGEON_ALGORITHMS: Record<DungeonAlgorithm, AlgorithmCopy> = {
  [DungeonAlgorithm.bsp]: {
    name: 'Rooms and corridors',
    short: 'Rooms',
    blurb:
      'Keeps cutting the map in half until the pieces are small, puts a room in each one, then joins them all up with corridors. You get the classic dungeon crawler layout.',
  },
  [DungeonAlgorithm.caves]: {
    name: 'Caves',
    short: 'Caves',
    blurb:
      'Starts as random noise, then every cell keeps copying whatever most of its neighbours are. The static slowly settles into smooth, winding caverns.',
  },
  [DungeonAlgorithm.drunkard]: {
    name: "Drunkard's walk",
    short: 'Drunkard',
    blurb:
      'One very lost digger staggers around at random, carving out everything it steps on, until enough of the map is open. You get lumpy, twisting tunnels.',
  },
}

export const SHARE_KEYS = {
  mode: 'm',
  algorithm: 'a',
  dungeonAlgorithm: 'd',
  size: 'z',
  view: 'v',
  seed: 's',
} as const
export const SHARE_NOTE_LINGER = 6000
/** Seeds are 32-bit, which is at most seven characters in base 36. */
export const SEED_MAX_CHARS = 7

export const copy = {
  title: 'Maze & Dungeon Generator',
  tagline:
    'Pick an algorithm and watch it build a maze or a dungeon one step at a time, then see the shortest way through it light up.',
  taglineFun:
    'Algorithms with no idea where the exit is. Watch them dig mazes and dungeons and then try to get back out.',
  modeLabel: 'Generator',
  modes: { [Mode.maze]: 'Maze', [Mode.dungeon]: 'Dungeon' },
  canvasLabel: {
    [Mode.maze]: 'Maze. Drag the start or end marker to move it.',
    [Mode.dungeon]: 'Dungeon map. Drag the entrance or exit marker to move it.',
  },
  viewLabel: 'View',
  views: { [MazeView.single]: 'One maze', [MazeView.race]: 'Race' },
  algorithmLabel: 'Algorithm',
  sizeLabel: 'Size',
  stepLabel: 'Step once',
  finish: 'Skip to the end',
  regenerate: { [Mode.maze]: 'New maze', [Mode.dungeon]: 'New dungeon' },
  export: 'Save PNG',
  fullscreen: { enter: 'Full screen', exit: 'Exit full screen' },
  hint: {
    [Mode.maze]: 'Drag the gold or green dot to move the start or the end.',
    [Mode.dungeon]: 'Drag the gold or green dot to move the entrance or the exit.',
  },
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
    title: 'Copy a link to this exact map',
    copied: 'Link copied. Anyone who opens it gets this exact map.',
    inBar: 'Copy the link from the address bar. This browser would not let the page do it.',
    loaded: 'Loaded the map from your link.',
  },
} as const
