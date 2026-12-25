import { EMPTY, FULL_TABLE, Position, cellCountOf } from './board'
import { ALL_PIECES, ORIENTATIONS, SINGLE_SQUARE, PieceSet, withoutPiece } from './pieces'

/** A cell of the full board by column and row. */
export const at = (x: number, y: number): number => y * FULL_TABLE.size + x

/** The orientation drawn like `000/0`, for tests that need a particular shape. */
export function shape(drawing: string): number {
  const wanted = drawing
    .split('/')
    .flatMap((row, y) => [...row].flatMap((mark, x) => (mark === '0' ? [`${x},${y}`] : [])))
    .join(' ')
  const index = ORIENTATIONS.findIndex(({ cells }) => cells.join(' ') === wanted)
  if (index < 0) throw new Error(`no such piece: ${drawing}`)
  return index
}

/** A set with only the given orientations' pieces in it. */
export const handOf = (...orientations: number[]): PieceSet =>
  orientations.reduce((set, orientation) => set | (1 << ORIENTATIONS[orientation].piece), 0)

/**
 * A full-size board with squares already down. Each seat's hand is missing the single square by default,
 * so it is past its first move.
 */
export function boardWith(
  taken: Partial<Record<number, readonly number[]>>,
  hands: Partial<Record<number, PieceSet>> = {}
): Position {
  const cells = new Int8Array(cellCountOf(FULL_TABLE)).fill(EMPTY)
  for (const [seat, squares] of Object.entries(taken)) {
    for (const cell of squares ?? []) cells[cell] = Number(seat)
  }
  return {
    table: FULL_TABLE,
    cells,
    hands: FULL_TABLE.starts.map(
      (_, seat) => hands[seat] ?? withoutPiece(ALL_PIECES, SINGLE_SQUARE)
    ),
  }
}

/** A full set with the given pieces already spent. */
export const handOfAllBut = (...pieces: number[]): PieceSet =>
  pieces.reduce(withoutPiece, ALL_PIECES)
