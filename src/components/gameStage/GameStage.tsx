import { ReactNode } from 'react'
import styles from './GameStage.module.scss'

interface GameStageProps {
  /** The two seats, left then right. */
  seats: ReactNode
  /** Something as wide as the two seats, under them: Othello's score meter. */
  meter?: ReactNode
  /** Undo, redo, new game and settings. Docked to the bottom of the screen on a phone. */
  actions: ReactNode
  /** The game's state as one sentence, for screen readers: the seats show it visually. */
  status: string
  /** The board. */
  children: ReactNode
}

/** A board game's table: the players and actions in a bar that sticks under the navbar, the board below. */
export function GameStage({ seats, meter, actions, status, children }: GameStageProps) {
  return (
    <div className={styles.stage}>
      <div className={styles.bar}>
        <div className={styles.seatGroup}>
          <div className={styles.seats}>{seats}</div>
          {meter}
        </div>
        {actions}
        <p className={styles.visuallyHidden} aria-live="polite">
          {status}
        </p>
      </div>
      {children}
    </div>
  )
}
