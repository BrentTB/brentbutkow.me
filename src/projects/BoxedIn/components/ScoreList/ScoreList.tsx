import { cssVars } from '../../../../utils/css-vars'
import { MAX_POINTS, SeatScore } from '../../engine/game'
import { gameCopy } from '../../data'
import { SEAT_LOOKS } from '../../seat-looks'
import { ColourMark } from '../ColourMark/ColourMark'
import styles from './ScoreList.module.scss'

interface ScoreListProps {
  /** One entry per seat. */
  scores: readonly SeatScore[]
  names: readonly string[]
}

/** The final scores, highest first, each with a bar out of the best score there is. */
export function ScoreList({ scores, names }: ScoreListProps) {
  const ranked = scores
    .map((score, seat) => ({ ...score, seat }))
    .sort((a, b) => b.points - a.points)
  return (
    <ol className={styles.list}>
      {ranked.map(({ seat, points, left }) => (
        <li key={seat} className={styles.row}>
          <div className={styles.head}>
            <ColourMark seat={seat} />
            <span className={styles.name}>{names[seat]}</span>
            <span className={styles.points}>{points}</span>
          </div>
          <div
            className={styles.bar}
            style={cssVars({
              '--seat-rgb': SEAT_LOOKS[seat].rgb,
              width: `${(points / MAX_POINTS) * 100}%`,
            })}
          />
          <span className={styles.left}>{gameCopy.squaresLeft(left)}</span>
        </li>
      ))}
    </ol>
  )
}
