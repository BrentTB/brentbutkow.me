import { EMPTY, cellsOf, reachOf } from '../../engine/board'
import { GameState, PlacedPiece, isOver, placedPieces } from '../../engine/game'
import { Seating, isBot } from '../../seating'
import { HeldPiece } from '../../useHeldPiece'

type ScenePiece = PlacedPiece & {
  /** Turned grey, because another player is being looked at. */
  isGrey: boolean
  /** Ringed, because a bot has just played it. */
  isRecent: boolean
}

/** Everything on the board, ready to draw. */
export type BoardScene = {
  size: number
  /** Start squares nobody has covered yet. */
  starts: readonly { seat: number; cell: number }[]
  pieces: readonly ScenePiece[]
  /** The corners one seat can build from. */
  dots: { seat: number; cells: readonly number[] } | null
  /** The held piece, over the spot it is aimed at. */
  ghost: { seat: number; cells: readonly number[]; fits: boolean } | null
}

type SceneOptions = {
  game: GameState
  seating: Seating
  /** The player being looked at, or null for everyone. */
  focus: number | null
  /** The person on turn, or null. */
  mover: number | null
  held: HeldPiece | null
}

export function boardScene({ game, seating, focus, mover, held }: SceneOptions): BoardScene {
  const { table, cells } = game
  const pieces = placedPieces(game)
  const over = isOver(game)
  // The bots' moves since a person last played, so you can see what changed.
  const lastPerson = pieces.map(({ seat }) => !isBot(seating[seat])).lastIndexOf(true)
  const dotted = over ? null : (focus ?? mover)

  return {
    size: table.size,
    starts: table.starts.flatMap((cell, seat) => (cells[cell] === EMPTY ? [{ seat, cell }] : [])),
    pieces: pieces.map((piece, index) => ({
      ...piece,
      isGrey: focus !== null && piece.seat !== focus,
      isRecent: focus === null && !over && index > lastPerson,
    })),
    dots: dotted === null ? null : { seat: dotted, cells: reachOf(game, dotted).anchors },
    ghost:
      mover === null || held === null || held.spot === null
        ? null
        : {
            seat: mover,
            cells: cellsOf(table, {
              orientation: held.orientation,
              cell: held.spot.y * table.size + held.spot.x,
            }),
            fits: held.fits,
          },
  }
}
