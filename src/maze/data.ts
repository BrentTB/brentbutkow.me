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

const BLOCK_WIDTH = 7

/** A block of the maze's wall with a character cut into it. */
export const wallBlock = (character: string): string =>
  [
    WALL.repeat(BLOCK_WIDTH),
    WALL + character.padStart(3).padEnd(BLOCK_WIDTH - 2) + WALL,
    WALL.repeat(BLOCK_WIDTH),
  ].join('\n')

const DOOR_WIDTH = Math.max(...Object.values(doors).map(({ label }) => label.length))

/** A door as it looks in the maze, with the page's name on it and a handle. */
export function doorArt(label: string): string {
  const row = (text: string) => `${WALL} ${text} ${WALL}`
  const blank = row(' '.repeat(DOOR_WIDTH))
  return [
    WALL.repeat(blank.length),
    blank,
    row(label.padEnd(DOOR_WIDTH)),
    blank,
    row(`${mazeCopy.openShort} o`.padStart(DOOR_WIDTH)),
    blank,
  ].join('\n')
}

export const mazeCopy = {
  name: 'The maze',
  hint: 'Arrow keys or WASD to walk. The gold doors are pages.',
  touchHint: 'Hold the arrows to walk. The gold doors are pages.',
  open: (label: string) => `Open ${label}`,
  openShort: 'Open',
  leave: 'Leave the maze',
}
