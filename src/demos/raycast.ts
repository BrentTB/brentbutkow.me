// A rough first-person maze in text. Letters on the map are doors, each one a page.

export type Door = { label: string; path: string }

const doors: Record<string, Door> = {
  E: { label: '~/experience', path: '/experience' },
  D: { label: '~/education', path: '/education' },
  P: { label: '~/projects', path: '/projects' },
  F: { label: '~/fun-stuff', path: '/fun-stuff' },
  A: { label: '~/achievements', path: '/achievements' },
  C: { label: '~/contact', path: '/contact' },
}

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
export const start: Player = { x: 7.5, y: 7.5, angle: 0 }

const FIELD_OF_VIEW = Math.PI / 3
const RADIUS = 0.22

const cellAt = (x: number, y: number): string => map[Math.floor(y)]?.[Math.floor(x)] ?? '#'
const isOpen = (x: number, y: number) => cellAt(x, y) === '.'

export function walk(player: Player, forward: number, side: number, turn: number): Player {
  const angle = player.angle + turn
  const dx = Math.cos(angle) * forward - Math.sin(angle) * side
  const dy = Math.sin(angle) * forward + Math.cos(angle) * side
  const fits = (x: number, y: number) =>
    isOpen(x - RADIUS, y - RADIUS) &&
    isOpen(x + RADIUS, y - RADIUS) &&
    isOpen(x - RADIUS, y + RADIUS) &&
    isOpen(x + RADIUS, y + RADIUS)
  const x = fits(player.x + dx, player.y) ? player.x + dx : player.x
  const y = fits(x, player.y + dy) ? player.y + dy : player.y
  return { x, y, angle }
}

type Hit = { distance: number; cell: string; along: number; sideways: boolean }

/** Steps a ray from cell to cell until it meets a wall or a door. */
function castRay({ x, y }: Player, angle: number): Hit {
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  let cellX = Math.floor(x)
  let cellY = Math.floor(y)
  const stepX = Math.sign(dx) || 1
  const stepY = Math.sign(dy) || 1
  const perX = Math.abs(1 / (dx || 1e-9))
  const perY = Math.abs(1 / (dy || 1e-9))
  let nextX = (dx > 0 ? cellX + 1 - x : x - cellX) * perX
  let nextY = (dy > 0 ? cellY + 1 - y : y - cellY) * perY
  let sideways = false
  let distance = 0
  for (let i = 0; i < 64; i++) {
    sideways = nextY < nextX
    distance = sideways ? nextY : nextX
    if (sideways) {
      cellY += stepY
      nextY += perY
    } else {
      cellX += stepX
      nextX += perX
    }
    if ((map[cellY]?.[cellX] ?? '#') !== '.') break
  }
  const at = sideways ? x + dx * distance : y + dy * distance
  return { distance, cell: map[cellY]?.[cellX] ?? '#', along: at - Math.floor(at), sideways }
}

const WALL = '@%#*+=-:.'
const FLOOR = '..,-~'

export type Screen = { text: string[]; doorMask: boolean[][]; ahead: Door | null }

/** Draws what the player sees as `rows` lines of `columns` characters. */
export function look(player: Player, columns: number, rows: number, aspect: number): Screen {
  const grid = Array.from({ length: rows }, () => Array<string>(columns).fill(' '))
  const doorMask = Array.from({ length: rows }, () => Array<boolean>(columns).fill(false))
  const planeDistance = (columns * aspect) / (2 * Math.tan(FIELD_OF_VIEW / 2))
  for (let column = 0; column < columns; column++) {
    const offset = Math.atan(((column - columns / 2) / (columns / 2)) * Math.tan(FIELD_OF_VIEW / 2))
    const hit = castRay(player, player.angle + offset)
    const depth = Math.max(0.05, hit.distance * Math.cos(offset))
    const height = planeDistance / depth
    const top = Math.floor((rows - height) / 2)
    const bottom = Math.ceil((rows + height) / 2)
    const door = doors[hit.cell]
    const shade = Math.min(WALL.length - 1, Math.floor(depth * 1.1) + (hit.sideways ? 1 : 0))
    for (let row = 0; row < rows; row++) {
      if (row < top) continue
      if (row >= bottom) {
        const near = (row - rows / 2) / (rows / 2)
        grid[row][column] = FLOOR[Math.min(FLOOR.length - 1, Math.floor(near * FLOOR.length))]
        continue
      }
      const up = (row - top) / Math.max(1, bottom - top)
      if (!door) {
        const mortar = Math.floor(up * 6) !== Math.floor((up + 1 / Math.max(6, bottom - top)) * 6)
        grid[row][column] = mortar && depth < 5 ? '_' : WALL[shade]
        continue
      }
      doorMask[row][column] = true
      const frame = hit.along < 0.1 || hit.along > 0.9 || up < 0.12
      grid[row][column] = frame ? '#' : ' '
    }
    // The page's name, written across the middle of its door.
    if (door) {
      const row = Math.floor(top + (bottom - top) * 0.4)
      // Seen from two of the four sides, a wall runs right to left.
      const facing = hit.sideways
        ? Math.sin(player.angle + offset) < 0
        : Math.cos(player.angle + offset) > 0
      const across = facing ? hit.along : 1 - hit.along
      const letter = Math.floor(((across - 0.14) / 0.72) * door.label.length)
      const previous = Math.floor(
        ((across - 0.14 - 1 / Math.max(1, height / aspect)) / 0.72) * door.label.length
      )
      if (letter !== previous && letter >= 0 && letter < door.label.length && grid[row]) {
        grid[row][column] = door.label[letter]
      }
    }
  }
  const front = castRay(player, player.angle)
  return {
    text: grid.map((row) => row.join('')),
    doorMask,
    ahead: front.distance < 1.1 ? (doors[front.cell] ?? null) : null,
  }
}
