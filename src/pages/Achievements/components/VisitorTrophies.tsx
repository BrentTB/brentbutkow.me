import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { visitorAchievementCopy, VISITOR_ACHIEVEMENT_ORDER } from '../../../achievements/data'
import { useVisitorAchievements } from '../../../achievements/useVisitorAchievements'
import { trophyFromLinkState, VisitorAchievement } from '../../../achievements/visitor-achievements'
import { TrophyIcon } from '../../../components/icons/TrophyIcon'
import pageStyles from '../AchievementsPage.module.scss'
import styles from './VisitorTrophies.module.scss'

export const LOCKED_HINT = 'Locked'

/**
 * Fun mode's trophy shelf for the visitor: a grid of badges, compact however many there are. Hovering,
 * focusing or tapping one shows it in a panel under the grid, styled like the unlock toast. It starts on the first trophy, or on the
 * one a toast linked to.
 */
export function VisitorTrophies() {
  const { unlocked } = useVisitorAchievements()
  const location = useLocation()
  const linked = trophyFromLinkState(location.state)
  const [selected, setSelected] = useState<VisitorAchievement>(
    linked ?? VISITOR_ACHIEVEMENT_ORDER[0]
  )
  // A toast clicked while already on this page arrives as a new location, not a remount.
  useEffect(() => {
    if (linked !== null) setSelected(linked)
  }, [location.key, linked])
  const total = VISITOR_ACHIEVEMENT_ORDER.length
  const selectedUnlocked = unlocked.includes(selected)

  return (
    <section className={pageStyles.yearGroup} aria-labelledby="visitor-trophies">
      <div className={styles.rail}>
        <h2 id="visitor-trophies" className={pageStyles.yearTitle}>
          yours
        </h2>
        <p className={styles.count}>
          {unlocked.length} of {total}
        </p>
      </div>
      <div>
        <ul className={styles.grid}>
          {VISITOR_ACHIEVEMENT_ORDER.map((id) => {
            const isUnlocked = unlocked.includes(id)
            return (
              <li key={id}>
                <button
                  type="button"
                  className={`${styles.tile} ${isUnlocked ? styles.unlocked : ''}`}
                  aria-pressed={selected === id}
                  aria-describedby={selected === id ? 'visitor-trophy-detail' : undefined}
                  onClick={() => setSelected(id)}
                  onMouseEnter={() => setSelected(id)}
                  onFocus={() => setSelected(id)}
                >
                  <span className={styles.badge} data-glyph-shield="">
                    <TrophyIcon className={styles.icon} />
                  </span>
                  <span className={styles.title}>{visitorAchievementCopy[id].title}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <div id="visitor-trophy-detail" className={styles.detailSlot} aria-live="polite">
          <div
            key={selected}
            className={`${styles.detail} ${selectedUnlocked ? styles.isUnlocked : ''}`}
          >
            <span className={styles.detailBadge} data-glyph-shield="">
              <TrophyIcon className={styles.icon} />
            </span>
            <span className={styles.detailText}>
              <span className={styles.detailTitle}>{visitorAchievementCopy[selected].title}</span>
              <span className={styles.detailBody}>
                {selectedUnlocked ? visitorAchievementCopy[selected].description : LOCKED_HINT}
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
