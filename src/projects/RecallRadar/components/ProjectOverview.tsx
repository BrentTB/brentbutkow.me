import { SafeLink } from '../../../components/utils/SafeLink'
import { getLinkArrow } from '../../../components/utils/link-arrow'
import {
  methodologyPoints,
  methodologySimple,
  recallRadarCopy,
  recallRadarLinks,
  techStack,
} from '../data'
import styles from './ProjectOverview.module.scss'

export function ProjectOverview() {
  return (
    <div className={styles.overview}>
      <section className={styles.row}>
        <h3 className={styles.heading}>The project</h3>
        <p className={styles.about}>{recallRadarCopy.about}</p>
      </section>

      <section className={styles.row}>
        <h3 className={styles.heading}>How it works</h3>
        <div>
          <ul className={styles.points}>
            {methodologySimple.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <details className={styles.technical}>
            <summary className={styles.technicalToggle}>The technical detail</summary>
            <ul className={styles.points}>
              {methodologyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      <section className={styles.row}>
        <h3 className={styles.heading}>Built with</h3>
        <dl className={styles.stack}>
          {techStack.map((group) => (
            <div key={group.area} className={styles.stackRow}>
              <dt>{group.area}</dt>
              <dd>{group.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.row}>
        <h3 className={styles.heading}>Data and code</h3>
        <ul className={styles.links}>
          {recallRadarLinks.map((link) => (
            <li key={link.href}>
              <SafeLink href={link.href}>
                {link.label} {getLinkArrow(false)}
              </SafeLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
