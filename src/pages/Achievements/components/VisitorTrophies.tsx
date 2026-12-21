import { useState } from 'react'
import { visitorAchievementCopy, VISITOR_ACHIEVEMENT_ORDER } from '../../../achievements/data'
import { useVisitorAchievements } from '../../../achievements/useVisitorAchievements'
import { VisitorAchievement } from '../../../achievements/visitor-achievements'
import { TrophyIcon } from '../../../components/icons/TrophyIcon'
import pageStyles from '../AchievementsPage.module.scss'
import styles from './VisitorTrophies.module.scss'

export const LOCKED_HINT = 'Locked'

/**
 * Fun mode's trophy shelf for the visitor: a grid of badges, compact however many there are. Hovering,
 * focusing or tapping one shows its description under the grid.
 */
export function VisitorTrophies() {
  const { unlocked } = useVisitorAchievements()
  const [selected, setSelected] = useState<VisitorAchievement | null>(null)
  const total = VISITOR_ACHIEVEMENT_ORDER.length
  const selectedUnlocked = selected !== null && unlocked.includes(selected)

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
                  <span className={styles.badge}>
                    <TrophyIcon className={styles.icon} />
                  </span>
                  <span className={styles.title}>{visitorAchievementCopy[id].title}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p id="visitor-trophy-detail" className={styles.detail} aria-live="polite">
          {selected === null
            ? null
            : selectedUnlocked
              ? visitorAchievementCopy[selected].description
              : LOCKED_HINT}
        </p>
      </div>
    </section>
  )
}
