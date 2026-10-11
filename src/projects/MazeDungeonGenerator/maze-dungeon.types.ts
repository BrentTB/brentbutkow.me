export const MazeAlgorithm = {
  backtracker: 'backtracker',
  prim: 'prim',
  kruskal: 'kruskal',
  wilson: 'wilson',
} as const
export type MazeAlgorithm = (typeof MazeAlgorithm)[keyof typeof MazeAlgorithm]

export const MazeSize = { small: 'small', medium: 'medium', large: 'large' } as const
export type MazeSize = (typeof MazeSize)[keyof typeof MazeSize]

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

export function isMazeSize(value: string | null): value is MazeSize {
  return Object.values<string | null>(MazeSize).includes(value)
}

export function isMazeView(value: string | null): value is MazeView {
  return Object.values<string | null>(MazeView).includes(value)
}
