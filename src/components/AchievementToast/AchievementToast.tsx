import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { routePaths } from '../../routes/routes.paths'
import { useFunMode } from '../../contexts/useFunMode'
import { useVisitorAchievements } from '../../achievements/useVisitorAchievements'
import {
  markAnnounced,
  trophyLinkState,
  VisitorAchievement,
} from '../../achievements/visitor-achievements'
import { visitorAchievementCopy } from '../../achievements/data'
import { TrophyIcon } from '../icons/TrophyIcon'
import { usePageVisible } from '../utils/usePageVisible'
import styles from './AchievementToast.module.scss'

export const TOAST_VISIBLE_MS = 4000
export const TOAST_EXIT_MS = 300
/** Time on screen after which leaving Fun mode or the tab counts the toast as seen. */
export const TOAST_SEEN_MS = 1000

/**
 * Fun mode's "achievement unlocked" toast. Shows each unannounced unlock in turn, including ones
 * earned in Professional mode, and marks it announced once it has left the screen. Leaving Fun mode
 * or the tab before `TOAST_SEEN_MS` keeps it queued for next time. Tabs share the queue, so a hidden
 * one shows nothing and leaves it for the tab on screen. Clicking it opens the Achievements page
 * with that trophy picked, and dismisses it.
 */
export function AchievementToast() {
  const { isFunMode } = useFunMode()
  const { unannounced } = useVisitorAchievements()
  const isVisible = usePageVisible()
  const current = isFunMode && isVisible ? unannounced[0] : undefined
  // Tracked per toast, so the next one in the queue never renders with the last one's exit.
  const [leavingId, setLeavingId] = useState<VisitorAchievement | null>(null)
  const leaving = current !== undefined && leavingId === current

  useEffect(() => {
    if (!current) return
    let seen = false
    const see = setTimeout(() => {
      seen = true
    }, TOAST_SEEN_MS)
    const leave = setTimeout(() => setLeavingId(current), TOAST_VISIBLE_MS)
    const done = setTimeout(() => markAnnounced(current), TOAST_VISIBLE_MS + TOAST_EXIT_MS)
    return () => {
      clearTimeout(see)
      clearTimeout(leave)
      clearTimeout(done)
      // Every showing starts fresh, even a repeat of the same trophy.
      setLeavingId(null)
      if (seen) markAnnounced(current)
    }
  }, [current])

  // The live region stays mounted in both modes, so screen readers hear the first toast too.
  return (
    <div className={styles.region} role="status">
      {current && (
        <Link
          key={current}
          to={routePaths.achievements}
          state={trophyLinkState(current)}
          className={`${styles.toast} ${leaving ? styles.leaving : ''}`}
          onClick={() => markAnnounced(current)}
        >
          <span className={styles.badge}>
            <TrophyIcon className={styles.icon} />
          </span>
          <span className={styles.text}>
            <span className={styles.kicker}>Achievement unlocked</span>
            <span className={styles.title}>{visitorAchievementCopy[current].title}</span>
          </span>
        </Link>
      )}
    </div>
  )
}
