import { visitorAchievementCopy, VISITOR_ACHIEVEMENT_ORDER } from '../../../achievements/data'
import { useVisitorAchievements } from '../../../achievements/useVisitorAchievements'
import { TrophyIcon } from '../../../components/icons/TrophyIcon'
import pageStyles from '../AchievementsPage.module.scss'
import styles from './VisitorTrophies.module.scss'

/** Fun mode's trophy shelf for the visitor: what they have unlocked on the site so far. */
export function VisitorTrophies() {
  const { unlocked } = useVisitorAchievements()
  const total = VISITOR_ACHIEVEMENT_ORDER.length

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
      <ul className={styles.list}>
        {VISITOR_ACHIEVEMENT_ORDER.map((id) => {
          const isUnlocked = unlocked.includes(id)
          const copy = visitorAchievementCopy[id]
          return (
            <li key={id} className={`${styles.row} ${isUnlocked ? styles.unlocked : ''}`}>
              <span className={styles.badge}>
                <TrophyIcon className={styles.icon} />
              </span>
              <span>
                <h3 className={styles.title}>{copy.title}</h3>
                <p className={styles.description}>{isUnlocked ? copy.description : 'Locked'}</p>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
