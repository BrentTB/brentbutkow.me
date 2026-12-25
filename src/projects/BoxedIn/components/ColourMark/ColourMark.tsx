import { cssVars } from '../../../../utils/css-vars'
import { SEAT_LOOKS } from '../../seat-looks'
import styles from './ColourMark.module.scss'

/** A seat's colour and shape as a small square, the same as one on the board. Decorative. */
export function ColourMark({ seat }: { seat: number }) {
  const { rgb, mark } = SEAT_LOOKS[seat]
  return (
    <svg
      viewBox="0 0 1 1"
      className={styles.mark}
      style={cssVars({ '--seat-rgb': rgb })}
      aria-hidden="true"
      focusable="false"
    >
      <path d={mark} />
    </svg>
  )
}
