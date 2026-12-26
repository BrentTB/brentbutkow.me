import { routePaths } from '../../routes/routes.paths'
import { SafeLink } from '../utils/SafeLink'
import { getLinkArrow } from '../utils/link-arrow'
import styles from './TimelineLink.module.scss'

/** The way from a career page to the same entries on the timeline. */
export function TimelineLink() {
  return (
    <SafeLink internal href={routePaths.timeline} className={styles.link}>
      See it on a timeline
      <span className={styles.arrow} aria-hidden="true">
        {getLinkArrow(true)}
      </span>
    </SafeLink>
  )
}
