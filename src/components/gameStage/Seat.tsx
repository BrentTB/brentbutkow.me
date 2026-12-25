import { ReactNode } from 'react'
import { cssVars } from '../../utils/css-vars'
import styles from './Seat.module.scss'

/** Which side of the bar a seat sits on. On a phone the right seat is mirrored. */
export const SeatSide = { left: 'left', right: 'right' } as const
export type SeatSide = (typeof SeatSide)[keyof typeof SeatSide]

interface SeatProps {
  /** The player's piece. */
  disc: ReactNode
  name: string
  /** A small pill beside the name, e.g. "You" online. */
  tag?: string
  /** The big number on the right, e.g. a disc count. Left out, there is none. */
  score?: number
  /** Lit: it is this player's turn. */
  active: boolean
  won: boolean
  /** Under the name: "to play", "thinking", "wins", a clock. */
  note?: ReactNode
  /** The glow on the lit seat, as comma-separated rgb. */
  rgb: string
  side: SeatSide
  /** A double-tap or double-click on the seat: opens this player's name for editing. */
  onEdit?: () => void
  /** Makes the seat a toggle button, for a game where a player can be singled out. */
  select?: {
    isSelected: boolean
    onSelect: () => void
    /** What a click does, on hover. */
    title: string
  }
  /** Mirrors a right-hand seat on every screen, not only on a phone. */
  mirrored?: boolean
}

/** One player at the table. The lit seat is whose turn it is, so there is no separate turn line. */
export function Seat({
  disc,
  name,
  tag,
  score,
  active,
  won,
  note,
  rgb,
  side,
  onEdit,
  select,
  mirrored = false,
}: SeatProps) {
  const shared = {
    className: styles.seat,
    'data-active': active || undefined,
    'data-won': won || undefined,
    'data-side': side,
    'data-mirrored': mirrored || undefined,
    style: cssVars({ '--seat-rgb': rgb }),
  }
  const content = (
    <>
      {disc}
      <span className={styles.text}>
        <span className={styles.name}>
          <span className={styles.nameText}>{name}</span>
          {tag !== undefined && <span className={styles.tag}>{tag}</span>}
        </span>
        <span className={styles.note}>{note ?? ' '}</span>
      </span>
      {score !== undefined && <span className={styles.score}>{score}</span>}
    </>
  )

  if (select !== undefined) {
    return (
      <button
        {...shared}
        type="button"
        aria-pressed={select.isSelected}
        title={select.title}
        onClick={select.onSelect}
      >
        {content}
      </button>
    )
  }
  return (
    <div
      {...shared}
      // A shortcut for pointers: the settings button reaches the same field from the keyboard.
      onDoubleClick={onEdit}
      data-editable={onEdit !== undefined || undefined}
    >
      {content}
    </div>
  )
}
