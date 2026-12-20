import { DungeonAlgorithm, Tile } from '../../maze-dungeon.types'
import { Rng, pickOne, randomInt } from '../../../../utils/rng'
import { StepGenerator } from '../stepper'
import { DungeonGrid, floodFrom } from './grid'

type Rect = { x: number; y: number; w: number; h: number }
type Leaf = { rect: Rect; room: Rect | null; children: [Leaf, Leaf] | null }

/** A leaf is never cut smaller than this, so there is room for a room and a wall around it. */
const MIN_LEAF = 8
const MIN_ROOM = 4

function centre(room: Rect): number[] {
  return [room.x + Math.floor(room.w / 2), room.y + Math.floor(room.h / 2)]
}

function split(rect: Rect, rng: Rng): Leaf {
  const canCutAcross = rect.h >= MIN_LEAF * 2
  const canCutDown = rect.w >= MIN_LEAF * 2
  if (!canCutAcross && !canCutDown) return { rect, room: null, children: null }

  // Cut the long way, so leaves stay roughly square instead of turning into ribbons.
  const across =
    canCutAcross &&
    (!canCutDown || rect.h > rect.w * 1.25 || (rect.w <= rect.h * 1.25 && rng() < 0.5))
  const length = across ? rect.h : rect.w
  const at = MIN_LEAF + randomInt(length - MIN_LEAF * 2 + 1, rng)
  const [first, second]: Rect[] = across
    ? [
        { x: rect.x, y: rect.y, w: rect.w, h: at },
        { x: rect.x, y: rect.y + at, w: rect.w, h: rect.h - at },
      ]
    : [
        { x: rect.x, y: rect.y, w: at, h: rect.h },
        { x: rect.x + at, y: rect.y, w: rect.w - at, h: rect.h },
      ]
  return { rect, room: null, children: [split(first, rng), split(second, rng)] }
}

function leavesOf(leaf: Leaf): Leaf[] {
  return leaf.children ? [...leavesOf(leaf.children[0]), ...leavesOf(leaf.children[1])] : [leaf]
}

/** Carves `cell` as `tile` if it is still rock; returns whether anything changed. */
function carve(grid: DungeonGrid, cell: number, tile: Tile): boolean {
  if (grid.tiles[cell] !== Tile.rock) return false
  grid.tiles[cell] = tile
  grid.cursor = cell
  return true
}

/**
 * Binary space partitioning: cut the map in two again and again, put a room in every piece, then join each
 * pair of pieces back up with a corridor. Tidy rectangular rooms, every one reachable.
 */
function* bsp(grid: DungeonGrid, rng: Rng): StepGenerator {
  const root = split({ x: 0, y: 0, w: grid.width, h: grid.height }, rng)

  for (const leaf of leavesOf(root)) {
    // At least one cell of rock on every side of the room, inside its own piece.
    const w = MIN_ROOM + randomInt(Math.max(1, leaf.rect.w - 2 - MIN_ROOM + 1), rng)
    const h = MIN_ROOM + randomInt(Math.max(1, leaf.rect.h - 2 - MIN_ROOM + 1), rng)
    const room = {
      x: leaf.rect.x + 1 + randomInt(Math.max(1, leaf.rect.w - 2 - w + 1), rng),
      y: leaf.rect.y + 1 + randomInt(Math.max(1, leaf.rect.h - 2 - h + 1), rng),
      w,
      h,
    }
    leaf.room = room
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) carve(grid, y * grid.width + x, Tile.floor)
      yield
    }
  }

  yield* connect(grid, root, rng)
  grid.cursor = -1
}

/** Joins the two halves of every cut with an L-shaped corridor, deepest cuts first. */
function* connect(grid: DungeonGrid, leaf: Leaf, rng: Rng): StepGenerator {
  if (!leaf.children) return
  yield* connect(grid, leaf.children[0], rng)
  yield* connect(grid, leaf.children[1], rng)

  const from = pickOne(leavesOf(leaf.children[0]), rng)?.room
  const to = pickOne(leavesOf(leaf.children[1]), rng)?.room
  if (!from || !to) return
  const [ax, ay] = centre(from)
  const [bx, by] = centre(to)
  const horizontalFirst = rng() < 0.5
  const cornerX = horizontalFirst ? bx : ax
  const cornerY = horizontalFirst ? ay : by

  for (const [x0, y0, x1, y1] of [
    [ax, ay, cornerX, cornerY],
    [cornerX, cornerY, bx, by],
  ]) {
    const dx = Math.sign(x1 - x0)
    const dy = Math.sign(y1 - y0)
    for (let x = x0, y = y0; ; x += dx, y += dy) {
      if (carve(grid, y * grid.width + x, Tile.corridor)) yield
      if (x === x1 && y === y1) break
    }
  }
}

/** How much of the map starts as rock before the caves are smoothed. */
const CAVE_FILL = 0.45
const CAVE_PASSES = 5

/**
 * Cellular automaton caves: scatter rock at random, then repeatedly turn each cell into whatever most of its
 * neighbours are. Noise settles into smooth, winding caverns. Pockets cut off from the biggest cave get
 * filled back in, so all of it can be walked.
 */
function* caves(grid: DungeonGrid, rng: Rng): StepGenerator {
  const { width, height, tiles } = grid
  const isEdge = (x: number, y: number) => x === 0 || y === 0 || x === width - 1 || y === height - 1

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      tiles[y * width + x] = isEdge(x, y) || rng() < CAVE_FILL ? Tile.rock : Tile.floor
    }
    grid.cursor = y * width
    yield
  }

  const next = new Uint8Array(tiles.length)
  for (let pass = 0; pass < CAVE_PASSES; pass++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const cell = y * width + x
        if (isEdge(x, y)) {
          next[cell] = Tile.rock
          continue
        }
        let rock = 0
        for (let ny = y - 1; ny <= y + 1; ny++) {
          for (let nx = x - 1; nx <= x + 1; nx++) {
            if ((nx !== x || ny !== y) && tiles[ny * width + nx] === Tile.rock) rock++
          }
        }
        next[cell] = rock >= 5 ? Tile.rock : rock <= 3 ? Tile.floor : tiles[cell]
      }
    }
    // Revealed a row at a time, so you can watch the smoothing sweep down the map.
    for (let y = 0; y < height; y++) {
      tiles.set(next.subarray(y * width, (y + 1) * width), y * width)
      grid.cursor = y * width
      yield
    }
  }

  yield* keepLargestRegion(grid)
  grid.cursor = -1
}

/** Fills every open region but the largest back in with rock, one region per step. */
function* keepLargestRegion(grid: DungeonGrid): StepGenerator {
  const seen = new Uint8Array(grid.tiles.length)
  const regions: number[][] = []
  for (let cell = 0; cell < grid.tiles.length; cell++) {
    if (seen[cell] || grid.tiles[cell] === Tile.rock) continue
    const { reached } = floodFrom(grid, cell)
    for (const member of reached) seen[member] = 1
    regions.push(reached)
  }

  if (regions.length === 0) {
    // Nothing survived the smoothing: open the middle so there is at least somewhere to stand.
    const middle = Math.floor(grid.height / 2) * grid.width + Math.floor(grid.width / 2)
    grid.tiles[middle] = Tile.floor
    yield
    return
  }

  const largest = regions.reduce((best, region) => (region.length > best.length ? region : best))
  for (const region of regions) {
    if (region === largest) continue
    for (const cell of region) grid.tiles[cell] = Tile.rock
    grid.cursor = region[0]
    yield
  }
}

/** How much of the map the drunkard digs out before stopping. */
const DRUNKARD_FLOOR = 0.4
/** A walk that somehow never reaches its target still stops, after this many moves per cell. */
const DRUNKARD_MAX_MOVES_PER_CELL = 200

/**
 * Drunkard's walk: one digger staggers around at random, carving out every cell it steps on, until enough of
 * the map is open. Organic, lumpy caves that are always one connected piece.
 */
function* drunkard(grid: DungeonGrid, rng: Rng): StepGenerator {
  const { width, height } = grid
  const interior = Math.max(1, (width - 2) * (height - 2))
  const target = Math.max(1, Math.floor(interior * DRUNKARD_FLOOR))
  let x = Math.floor(width / 2)
  let y = Math.floor(height / 2)
  let open = 0

  if (carve(grid, y * width + x, Tile.floor)) open++
  yield

  for (let moves = 0; open < target && moves < interior * DRUNKARD_MAX_MOVES_PER_CELL; moves++) {
    const direction = randomInt(4, rng)
    if (direction === 0) y = Math.max(1, y - 1)
    else if (direction === 1) x = Math.min(width - 2, x + 1)
    else if (direction === 2) y = Math.min(height - 2, y + 1)
    else x = Math.max(1, x - 1)
    // Only new ground counts as a step: wandering over dug cells is invisible, so it costs no time.
    if (carve(grid, y * width + x, Tile.floor)) {
      open++
      yield
    }
  }
  grid.cursor = -1
}

export const DUNGEON_BUILDERS: Record<
  DungeonAlgorithm,
  (grid: DungeonGrid, rng: Rng) => StepGenerator
> = {
  [DungeonAlgorithm.bsp]: bsp,
  [DungeonAlgorithm.caves]: caves,
  [DungeonAlgorithm.drunkard]: drunkard,
}
