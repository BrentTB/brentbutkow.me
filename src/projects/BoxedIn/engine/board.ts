import {
  ALL_PIECES,
  ORIENTATIONS,
  ORIENTATIONS_OF,
  PIECE_COUNT,
  PieceSet,
  hasPiece,
  withoutPiece,
} from './pieces'

/** The board and who sits where. */
export type Table = {
  /** Squares along one side. */
  size: number
  /** The square each seat's first piece must cover, as a cell index. Its length is the number of seats. */
  starts: readonly number[]
}

const FULL_SIZE = 20

/** The full game: four seats, clockwise from the top left corner. */
export const FULL_TABLE: Table = {
  size: FULL_SIZE,
  starts: [0, FULL_SIZE - 1, FULL_SIZE * FULL_SIZE - 1, FULL_SIZE * (FULL_SIZE - 1)],
}

export const cellCountOf = (table: Table): number => table.size * table.size

/** What an empty cell holds. Any other value is the seat whose piece covers it. */
export const EMPTY = -1

/** An orientation with the top left of its bounding box on `cell`. */
export type Placement = {
  orientation: number
  cell: number
}

/** What is on the board and in each seat's hand. */
export type Position = {
  table: Table
  cells: Int8Array
  /** The pieces each seat still holds. */
  hands: readonly PieceSet[]
}

/** Where one seat can build. */
export type Reach = {
  /** 1 for each cell the seat may cover: empty, and not along the side of its own pieces. */
  open: Uint8Array
  /** 1 for each open cell a new piece can join on at. */
  isAnchor: Uint8Array
  /** The same anchors as cell indexes, in reading order. */
  anchors: readonly number[]
}

/** Whether the bounding box of a placement stays on the board. */
export function isOnBoard(table: Table, { orientation, cell }: Placement): boolean {
  const shape = ORIENTATIONS[orientation]
  if (shape === undefined || cell < 0 || cell >= cellCountOf(table)) return false
  return (
    (cell % table.size) + shape.width <= table.size &&
    Math.floor(cell / table.size) + shape.height <= table.size
  )
}

const offsetsBySize = new Map<number, readonly (readonly number[])[]>()

/** For each orientation, how far each of its squares is from its top left cell on a board this wide. */
function offsetsFor(size: number): readonly (readonly number[])[] {
  let offsets = offsetsBySize.get(size)
  if (offsets === undefined) {
    offsets = ORIENTATIONS.map(({ cells }) => cells.map(([x, y]) => y * size + x))
    offsetsBySize.set(size, offsets)
  }
  return offsets
}

/** The cells a placement covers. Only meaningful for one that is on the board. */
export const cellsOf = (table: Table, { orientation, cell }: Placement): number[] =>
  offsetsFor(table.size)[orientation].map((offset) => cell + offset)

export function reachOf({ table, cells, hands }: Position, seat: number): Reach {
  const { size } = table
  const open = new Uint8Array(cells.length)
  const isAnchor = new Uint8Array(cells.length)
  const isFirst = hands[seat] === ALL_PIECES
  const anchors: number[] = []

  for (let cell = 0; cell < cells.length; cell++) {
    if (cells[cell] !== EMPTY) continue
    const x = cell % size
    const left = x > 0
    const right = x < size - 1
    const up = cell >= size
    const down = cell < cells.length - size

    const touchesSide =
      (left && cells[cell - 1] === seat) ||
      (right && cells[cell + 1] === seat) ||
      (up && cells[cell - size] === seat) ||
      (down && cells[cell + size] === seat)
    if (touchesSide) continue
    open[cell] = 1

    const joins = isFirst
      ? cell === table.starts[seat]
      : (up && left && cells[cell - size - 1] === seat) ||
        (up && right && cells[cell - size + 1] === seat) ||
        (down && left && cells[cell + size - 1] === seat) ||
        (down && right && cells[cell + size + 1] === seat)
    if (joins) {
      isAnchor[cell] = 1
      anchors.push(cell)
    }
  }
  return { open, isAnchor, anchors }
}

/** Whether a piece with these offsets, on the board at `cell`, covers only open cells and joins at a corner. */
function joinsOn(reach: Reach, offsets: readonly number[], cell: number): boolean {
  let joined = false
  for (let index = 0; index < offsets.length; index++) {
    const at = cell + offsets[index]
    if (reach.open[at] === 0) return false
    if (reach.isAnchor[at] === 1) joined = true
  }
  return joined
}

/** Whether a seat may play this placement. Pass `reach` when checking many against one position. */
export function isLegal(
  position: Position,
  seat: number,
  placement: Placement,
  reach: Reach = reachOf(position, seat)
): boolean {
  if (!isOnBoard(position.table, placement)) return false
  if (!hasPiece(position.hands[seat], ORIENTATIONS[placement.orientation].piece)) return false
  return joinsOn(reach, offsetsFor(position.table.size)[placement.orientation], placement.cell)
}

/** Whether a square of the piece listed before `square` lands on an anchor. */
function hasEarlierAnchor(
  reach: Reach,
  offsets: readonly number[],
  cell: number,
  square: number
): boolean {
  for (let index = 0; index < square; index++) {
    if (reach.isAnchor[cell + offsets[index]] === 1) return true
  }
  return false
}

/**
 * Calls `visit` with each legal placement of one piece, once each, in a fixed order. Stops early when
 * `visit` returns true, and says whether it did.
 */
function someMoveOf(
  position: Position,
  reach: Reach,
  piece: number,
  visit: (placement: Placement) => boolean
): boolean {
  const { size } = position.table
  const { anchors } = reach
  const allOffsets = offsetsFor(size)
  for (const orientation of ORIENTATIONS_OF[piece]) {
    const { cells, width, height } = ORIENTATIONS[orientation]
    const offsets = allOffsets[orientation]
    // A legal placement covers an anchor, so sliding each square of the piece onto each anchor finds them all.
    for (let square = 0; square < cells.length; square++) {
      const x = cells[square][0]
      for (let index = 0; index < anchors.length; index++) {
        const cell = anchors[index] - offsets[square]
        const left = (anchors[index] % size) - x
        if (left < 0 || left + width > size || cell < 0) continue
        if (cell + (height - 1) * size >= size * size) continue
        // One covering two anchors comes up once for each: only the first of its squares on one counts.
        if (hasEarlierAnchor(reach, offsets, cell, square)) continue
        if (joinsOn(reach, offsets, cell) && visit({ orientation, cell })) return true
      }
    }
  }
  return false
}

/** Every legal placement for a seat. The order is fixed, so a seeded bot repeats itself. */
export function legalMoves(
  position: Position,
  seat: number,
  reach: Reach = reachOf(position, seat)
): Placement[] {
  const moves: Placement[] = []
  for (let piece = 0; piece < PIECE_COUNT; piece++) {
    if (!hasPiece(position.hands[seat], piece)) continue
    someMoveOf(position, reach, piece, (placement) => {
      moves.push(placement)
      return false
    })
  }
  return moves
}

/** The pieces a seat could place somewhere right now. */
export function placeablePieces(
  position: Position,
  seat: number,
  reach: Reach = reachOf(position, seat)
): PieceSet {
  let set: PieceSet = 0
  for (let piece = 0; piece < PIECE_COUNT; piece++) {
    if (!hasPiece(position.hands[seat], piece)) continue
    if (someMoveOf(position, reach, piece, () => true)) set |= 1 << piece
  }
  return set
}

/** Whether a seat has any legal placement. Stops at the first it finds. */
export function hasMove(position: Position, seat: number): boolean {
  const reach = reachOf(position, seat)
  if (reach.anchors.length === 0) return false
  for (let piece = 0; piece < PIECE_COUNT; piece++) {
    if (!hasPiece(position.hands[seat], piece)) continue
    if (someMoveOf(position, reach, piece, () => true)) return true
  }
  return false
}

/** The position after a placement, which the caller has checked is legal. */
export function place(position: Position, seat: number, placement: Placement): Position {
  const cells = position.cells.slice()
  for (const cell of cellsOf(position.table, placement)) cells[cell] = seat
  const { piece } = ORIENTATIONS[placement.orientation]
  return {
    table: position.table,
    cells,
    hands: position.hands.map((hand, index) => (index === seat ? withoutPiece(hand, piece) : hand)),
  }
}
