import { Door, doors, FLOOR, map, Player, WALL } from './data'

const FIELD_OF_VIEW = Math.PI / 3
/** How close the player gets to a wall. */
const RADIUS = 0.22
/** How close a door has to be to open it. */
const REACH = 1.1

const cellAt = (x: number, y: number): string => map[Math.floor(y)]?.[Math.floor(x)] ?? WALL
const isOpen = (x: number, y: number) => cellAt(x, y) === FLOOR

/** Moves the player, sliding along any wall in the way. */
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

type Hit = {
  distance: number
  cell: string
  /** Where on the wall it landed, from 0 to 1. */
  along: number
  /** Whether that wall runs east to west. */
  sideways: boolean
}

/** Steps a ray from square to square until it meets a wall or a door. */
export function castRay({ x, y }: Player, angle: number): Hit {
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  let cellX = Math.floor(x)
  let cellY = Math.floor(y)
  const perX = Math.abs(1 / (dx || 1e-9))
  const perY = Math.abs(1 / (dy || 1e-9))
  let nextX = (dx > 0 ? cellX + 1 - x : x - cellX) * perX
  let nextY = (dy > 0 ? cellY + 1 - y : y - cellY) * perY
  let sideways = false
  let distance = 0
  // The map has a wall all the way round, so this always ends.
  do {
    sideways = nextY < nextX
    distance = sideways ? nextY : nextX
    if (sideways) {
      cellY += dy > 0 ? 1 : -1
      nextY += perY
    } else {
      cellX += dx > 0 ? 1 : -1
      nextX += perX
    }
  } while (cellAt(cellX, cellY) === FLOOR)
  const at = sideways ? x + dx * distance : y + dy * distance
  return { distance, cell: cellAt(cellX, cellY), along: at - Math.floor(at), sideways }
}

/** The door right in front of the player, if there is one. */
export function doorAhead(player: Player): Door | null {
  const { distance, cell } = castRay(player, player.angle)
  return distance < REACH ? (doors[cell] ?? null) : null
}

/** What a character is part of, which decides its colour. */
export const Tone = { none: 0, floor: 1, far: 2, middle: 3, near: 4, door: 5 } as const
export type Tone = (typeof Tone)[keyof typeof Tone]

/** From close by to far away. */
const WALL_SHADES = '@%#*+=-:.'
const FLOOR_SHADES = '..,-~'

export type View = { columns: number; rows: number; characters: string[]; tones: Uint8Array }

export const createView = (columns: number, rows: number): View => ({
  columns,
  rows,
  characters: Array<string>(columns * rows).fill(' '),
  tones: new Uint8Array(columns * rows),
})

const toneAt = (depth: number): Tone =>
  depth < 2.5 ? Tone.near : depth < 5 ? Tone.middle : Tone.far

/** Fills `view` with what the player sees. `aspect` is a character's width over its height. */
export function look(player: Player, view: View, aspect: number) {
  const { columns, rows, characters, tones } = view
  characters.fill(' ')
  tones.fill(Tone.none)
  const planeDistance = (columns * aspect) / (2 * Math.tan(FIELD_OF_VIEW / 2))
  for (let column = 0; column < columns; column++) {
    const offset = Math.atan(((column - columns / 2) / (columns / 2)) * Math.tan(FIELD_OF_VIEW / 2))
    const { distance, cell, along, sideways } = castRay(player, player.angle + offset)
    const depth = Math.max(0.05, distance * Math.cos(offset))
    const height = planeDistance / depth
    const top = Math.floor((rows - height) / 2)
    const bottom = Math.ceil((rows + height) / 2)
    const door = doors[cell]
    const shade = Math.min(WALL_SHADES.length - 1, Math.floor(depth * 1.1) + (sideways ? 1 : 0))
    for (let row = Math.max(0, top); row < rows; row++) {
      const at = row * columns + column
      if (row >= bottom) {
        const near = (row - rows / 2) / (rows / 2)
        const step = Math.min(FLOOR_SHADES.length - 1, Math.floor(near * FLOOR_SHADES.length))
        characters[at] = FLOOR_SHADES[step]
        tones[at] = Tone.floor
        continue
      }
      const down = (row - top) / Math.max(1, bottom - top)
      if (door) {
        const isFrame = along < 0.08 || along > 0.92 || down < 0.1
        const isHandle = Math.abs(along - 0.84) < 0.025 && Math.abs(down - 0.58) < 0.03
        characters[at] = isFrame ? '#' : isHandle ? 'o' : ' '
        tones[at] = Tone.door
        continue
      }
      const nextDown = down + 1 / Math.max(6, bottom - top)
      const isMortar = depth < 5 && Math.floor(down * 6) !== Math.floor(nextDown * 6)
      characters[at] = isMortar ? '_' : WALL_SHADES[shade]
      tones[at] = toneAt(depth)
    }
    if (!door) continue
    // The page's name, written across its door. Seen from two of the four sides, a wall runs right to left.
    const row = Math.floor(top + (bottom - top) * 0.36)
    if (row < 0 || row >= rows) continue
    const isMirrored = sideways
      ? Math.sin(player.angle + offset) > 0
      : Math.cos(player.angle + offset) < 0
    const across = isMirrored ? 1 - along : along
    const letterAt = (position: number) =>
      Math.floor(((position - 0.14) / 0.72) * door.label.length)
    const letter = letterAt(across)
    const isFirstColumn = letter !== letterAt(across - aspect / Math.max(1, height))
    if (isFirstColumn && letter >= 0 && letter < door.label.length) {
      characters[row * columns + column] = door.label[letter]
    }
  }
}
