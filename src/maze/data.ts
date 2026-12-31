import { routePaths } from '../routes/routes.paths'

export type Door = { label: string; path: string }

const doorTo = (path: string): Door => ({ label: `~${path}`, path })

/** The letters on the map that are doors. */
export const doors: Record<string, Door> = {
  E: doorTo(routePaths.experience),
  D: doorTo(routePaths.education),
  A: doorTo(routePaths.achievements),
  P: doorTo(routePaths.projects),
  F: doorTo(routePaths.funStuff),
  C: doorTo(routePaths.contact),
}

export const FLOOR = '.'
export const WALL = '#'

/** Seen from above, one character to a square. */
export const map = [
  '################',
  '#.....#........#',
  '#.###.#.####.#.E',
  '#.#...#....#.#.#',
  '#.#.#####.##.#.#',
  '#.#.....#....#.#',
  'D...###.####.#.#',
  '#.#.#......#...#',
  '###.#.####.###.#',
  '#...#.#..#.....P',
  '#.###.#..###.###',
  '#.....#........#',
  '#.###.####.###.#',
  '#.#......#.#...A',
  '#...#.##...#.#.#',
  '#####F######C###',
]

export type Player = { x: number; y: number; angle: number }

/** Facing down a corridor, in the middle of the map. */
export const START: Player = { x: 7.5, y: 7.5, angle: 0 }

export const mazeCopy = {
  name: 'The maze',
  hint: 'Arrow keys or WASD to walk. The gold doors are pages.',
  touchHint: 'Hold the arrows to walk. The gold doors are pages.',
  open: (label: string) => `Open ${label}`,
  leave: 'Leave the maze',
  map: 'Map',
}
