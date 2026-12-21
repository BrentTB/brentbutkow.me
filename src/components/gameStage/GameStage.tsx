import { ReactNode } from 'react'
import { SwapIcon } from './SwapIcon'
import { stageCopy } from './stage-copy'
import styles from './GameStage.module.scss'

interface GameStageProps {
  /** The two seats, left then right. */
  seats: readonly [ReactNode, ReactNode]
  /** Trades the seats: who went first goes second. Left out, there is no swap button. */
  onSwap?: () => void
  /** Something as wide as the two seats, under them: Othello's score meter. */
  meter?: ReactNode
  /** Undo, redo, new game and settings. Docked to the bottom of the screen on a phone. */
  actions: ReactNode
  /** The game's state as one sentence, for screen readers: the seats show it visually. */
  status: string
  /** A short notice hung under the bar, so it stays in view while the bar sticks. Not announced: say it in `status` too. */
  notice?: ReactNode
  /** The board. */
  children: ReactNode
}

/** A board game's table: the players and actions in a bar that sticks under the navbar, the board below. */
export function GameStage({
  seats,
  onSwap,
  meter,
  actions,
  status,
  notice,
  children,
}: GameStageProps) {
  return (
    <div className={styles.stage}>
      <div className={styles.bar}>
        <div className={styles.seatGroup}>
          <div className={styles.seats}>
            {seats[0]}
            {onSwap && (
              <button
                type="button"
                className={styles.swap}
                onClick={onSwap}
                aria-label={stageCopy.swapSeats}
                title={stageCopy.swapSeatsHint}
              >
                <SwapIcon />
              </button>
            )}
            {seats[1]}
          </div>
          {meter}
        </div>
        {actions}
        <p className={styles.visuallyHidden} aria-live="polite">
          {status}
        </p>
        {notice && <div className={styles.notice}>{notice}</div>}
      </div>
      {children}
    </div>
  )
}
