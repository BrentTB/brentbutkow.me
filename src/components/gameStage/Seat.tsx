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
}

/** One player at the table. The lit seat is whose turn it is, so there is no separate turn line. */
export function Seat({ disc, name, tag, score, active, won, note, rgb, side }: SeatProps) {
  return (
    <div
      className={styles.seat}
      data-active={active || undefined}
      data-won={won || undefined}
      data-side={side}
      style={cssVars({ '--seat-rgb': rgb })}
    >
      {disc}
      <span className={styles.text}>
        <span className={styles.name}>
          <span className={styles.nameText}>{name}</span>
          {tag !== undefined && <span className={styles.tag}>{tag}</span>}
        </span>
        <span className={styles.note}>{note ?? ' '}</span>
      </span>
      {score !== undefined && <span className={styles.score}>{score}</span>}
    </div>
  )
}
