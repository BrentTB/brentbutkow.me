import { ORIENTATIONS_OF, PIECE_COUNT, PieceSet, hasPiece } from '../../engine/pieces'
import { HeldPiece } from '../../useHeldPiece'
import { PIECE_NAMES, gameCopy } from '../../data'
import { PieceDrawing } from './PieceDrawing'
import styles from './Tray.module.scss'

/** Biggest first: those are the ones to get rid of early. */
const TRAY_ORDER = Array.from({ length: PIECE_COUNT }, (_, index) => PIECE_COUNT - 1 - index)

interface TrayProps {
  seat: number
  /** The pieces this player still has. */
  hand: PieceSet
  label: string
  /** The ones that fit somewhere, when it is this player's turn here. Null means only looking. */
  placeable: PieceSet | null
  held: HeldPiece | null
  /** `byKeyboard` when it was picked with Enter or Space rather than a pointer. */
  onPick: (piece: number, byKeyboard: boolean) => void
}

/** A player's pieces. Placed ones leave a faint gap on a wide screen, and drop out of the row on a phone. */
export function Tray({ seat, hand, label, placeable, held, onPick }: TrayProps) {
  return (
    <div className={styles.tray} role="group" aria-label={label}>
      {TRAY_ORDER.map((piece) => {
        const isPlaced = !hasPiece(hand, piece)
        const isStuck = !isPlaced && placeable !== null && !hasPiece(placeable, piece)
        const isHeld = placeable !== null && held?.piece === piece
        return (
          <button
            key={piece}
            type="button"
            className={styles.piece}
            data-placed={isPlaced || undefined}
            data-stuck={isStuck || undefined}
            aria-pressed={placeable === null ? undefined : isHeld}
            aria-label={gameCopy.pieceLabel(PIECE_NAMES[piece], isPlaced, isStuck)}
            disabled={isPlaced || placeable === null}
            // A click made by a key press counts no pointer clicks.
            onClick={(event) => onPick(piece, event.detail === 0)}
          >
            <PieceDrawing
              seat={seat}
              orientation={isHeld && held ? held.orientation : ORIENTATIONS_OF[piece][0]}
            />
          </button>
        )
      })}
    </div>
  )
}
