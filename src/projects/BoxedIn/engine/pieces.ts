/** A square as [column, row]. */
export type Square = readonly [number, number]

/** One way up of one piece, pushed against the top left of its bounding box. */
export type Orientation = {
  /** Index into `PIECES`. */
  piece: number
  cells: readonly Square[]
  width: number
  height: number
}

/** The 21 pieces, smallest first. `0` is a square, `.` a gap, `/` a new row. */
const PIECE_DRAWINGS = [
  '0',
  '00',
  '000',
  '00/0',
  '0000',
  '000/0',
  '000/.0',
  '00/00',
  '00/.00',
  '.00/00/.0',
  '00000',
  '0000/0',
  '000/..00',
  '000/00',
  '000/.0/.0',
  '000/0.0',
  '000/0/0',
  '0/00/.00',
  '.0/000/.0',
  '0000/.0',
  '00/.0/.00',
]

const parse = (drawing: string): Square[] =>
  drawing
    .split('/')
    .flatMap((row, y) => [...row].flatMap((mark, x): Square[] => (mark === '0' ? [[x, y]] : [])))

/** Pushes the squares against the top left and puts them in reading order, so equal shapes compare equal. */
function normalise(cells: readonly Square[]): Square[] {
  const left = Math.min(...cells.map(([x]) => x))
  const top = Math.min(...cells.map(([, y]) => y))
  return cells
    .map(([x, y]): Square => [x - left, y - top])
    .sort(([ax, ay], [bx, by]) => ay - by || ax - bx)
}

const mirror = (cells: readonly Square[]) => normalise(cells.map(([x, y]): Square => [-x, y]))
/** A quarter turn clockwise as seen on screen, where y grows downwards. */
const quarterTurn = (cells: readonly Square[]) => normalise(cells.map(([x, y]): Square => [-y, x]))

const keyOf = (cells: readonly Square[]): string => cells.join(' ')

/** Every distinct way up of one piece: four turns, then four turns of its mirror image. */
function waysUp(cells: readonly Square[]): Square[][] {
  const seen = new Map<string, Square[]>()
  for (const face of [normalise(cells), mirror(cells)]) {
    let turned = face
    for (let turn = 0; turn < 4; turn++) {
      if (!seen.has(keyOf(turned))) seen.set(keyOf(turned), turned)
      turned = quarterTurn(turned)
    }
  }
  return [...seen.values()]
}

/** The pieces as squares, in the order their indexes mean. */
const PIECES: readonly (readonly Square[])[] = PIECE_DRAWINGS.map(parse)

/**
 * All 91 ways up. A placement travels as an index into this table, so its order is a contract: moving a
 * row changes what every recorded move means.
 */
export const ORIENTATIONS: readonly Orientation[] = PIECES.flatMap((cells, piece) =>
  waysUp(cells).map((turned) => ({
    piece,
    cells: turned,
    width: Math.max(...turned.map(([x]) => x)) + 1,
    height: Math.max(...turned.map(([, y]) => y)) + 1,
  }))
)

const indexByShape = new Map(ORIENTATIONS.map(({ cells }, index) => [keyOf(cells), index]))

function indexOfShape(cells: readonly Square[]): number {
  const index = indexByShape.get(keyOf(cells))
  if (index === undefined) throw new Error('pieces: a turned piece is missing from the table')
  return index
}

/** The orientation each one becomes after a quarter turn clockwise. */
export const TURNED: readonly number[] = ORIENTATIONS.map(({ cells }) =>
  indexOfShape(quarterTurn(cells))
)
/** The orientation each one becomes when mirrored left to right. */
export const FLIPPED: readonly number[] = ORIENTATIONS.map(({ cells }) =>
  indexOfShape(mirror(cells))
)

export const PIECE_COUNT = PIECES.length
/** Squares in each piece, by piece index. */
export const PIECE_SIZES: readonly number[] = PIECES.map((cells) => cells.length)
/** Squares in a full set. */
export const TOTAL_SQUARES = PIECE_SIZES.reduce((sum, size) => sum + size, 0)
/** The single square: finishing on it scores extra. */
export const SINGLE_SQUARE = PIECE_SIZES.indexOf(1)

/** Every orientation of each piece, by piece index. The first is how the piece is dealt. */
export const ORIENTATIONS_OF: readonly (readonly number[])[] = PIECES.map((_, piece) =>
  ORIENTATIONS.flatMap((orientation, index) => (orientation.piece === piece ? [index] : []))
)

/** A set of pieces as a bitmask, bit n for piece n. */
export type PieceSet = number

export const ALL_PIECES: PieceSet = 2 ** PIECE_COUNT - 1
export const hasPiece = (set: PieceSet, piece: number): boolean => (set & (1 << piece)) !== 0
export const withoutPiece = (set: PieceSet, piece: number): PieceSet => set & ~(1 << piece)

/** How many squares a set of pieces adds up to. */
export const squaresIn = (set: PieceSet): number =>
  PIECE_SIZES.reduce((sum, size, piece) => (hasPiece(set, piece) ? sum + size : sum), 0)
