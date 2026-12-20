import { LOW_CLOCK_SECONDS, formatClock, useTurnClock } from './useTurnClock'
import styles from './SeatClock.module.scss'

interface SeatClockProps {
  /** The deadline from the room, or null when no clock is running. */
  turnEndsAt: string | null
  /** The room's time per move, shown on the seat that is waiting. */
  limitSeconds: number
  /** Whether it is this seat's move, so the clock is counting down here. */
  active: boolean
}

/**
 * A seat's move clock: counting down on the seat to move, the full allowance on the other. Left out of
 * any live region so it is not read aloud once a second.
 */
export function SeatClock({ turnEndsAt, limitSeconds, active }: SeatClockProps) {
  const secondsLeft = useTurnClock(turnEndsAt)
  if (!active || secondsLeft === null) {
    return (
      <span className={styles.clock} data-idle="true">
        {formatClock(limitSeconds)}
      </span>
    )
  }
  return (
    <span className={styles.clock} data-low={secondsLeft <= LOW_CLOCK_SECONDS || undefined}>
      {formatClock(secondsLeft)}
    </span>
  )
}
