/** Which family of generator the page is showing. */
export const Mode = { maze: 'maze', dungeon: 'dungeon' } as const
export type Mode = (typeof Mode)[keyof typeof Mode]

export const MazeAlgorithm = {
  backtracker: 'backtracker',
  prim: 'prim',
  kruskal: 'kruskal',
  wilson: 'wilson',
} as const
export type MazeAlgorithm = (typeof MazeAlgorithm)[keyof typeof MazeAlgorithm]

export const DungeonAlgorithm = { bsp: 'bsp', caves: 'caves', drunkard: 'drunkard' } as const
export type DungeonAlgorithm = (typeof DungeonAlgorithm)[keyof typeof DungeonAlgorithm]

/** What a dungeon cell is. Stored per cell in a byte; anything not carved is rock. */
export const Tile = { rock: 0, floor: 1, corridor: 2 } as const
export type Tile = (typeof Tile)[keyof typeof Tile]

export const GridSize = { small: 'small', medium: 'medium', large: 'large' } as const
export type GridSize = (typeof GridSize)[keyof typeof GridSize]

export const MazeView = { single: 'single', race: 'race' } as const
export type MazeView = (typeof MazeView)[keyof typeof MazeView]

/** What a cell is doing right now, for the renderer. Stored per cell in a byte. */
export const CellState = { untouched: 0, frontier: 1, active: 2, done: 3 } as const
export type CellState = (typeof CellState)[keyof typeof CellState]

export const RunPhase = { building: 'building', solving: 'solving', done: 'done' } as const
export type RunPhase = (typeof RunPhase)[keyof typeof RunPhase]

/** Which solver marker a drag is moving. */
export const Marker = { start: 'start', goal: 'goal' } as const
export type Marker = (typeof Marker)[keyof typeof Marker]

export type GridDimensions = { width: number; height: number }

/** Guards for values read from outside (a URL, a dropdown's string): never trust them with a cast. */
export function isMazeAlgorithm(value: string | null): value is MazeAlgorithm {
  return Object.values<string | null>(MazeAlgorithm).includes(value)
}

export function isMode(value: string | null): value is Mode {
  return Object.values<string | null>(Mode).includes(value)
}

export function isDungeonAlgorithm(value: string | null): value is DungeonAlgorithm {
  return Object.values<string | null>(DungeonAlgorithm).includes(value)
}

export function isGridSize(value: string | null): value is GridSize {
  return Object.values<string | null>(GridSize).includes(value)
}

export function isMazeView(value: string | null): value is MazeView {
  return Object.values<string | null>(MazeView).includes(value)
}
