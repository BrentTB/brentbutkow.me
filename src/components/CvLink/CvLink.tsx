import { SafeLink } from '../utils/SafeLink'
import { CV_DOWNLOAD_NAME } from '../../data/cv'
import { VisitorAchievement, unlock } from '../../achievements/visitor-achievements'
import styles from './CvLink.module.scss'

interface CvLinkProps {
  /** Where the CV downloads from; renders nothing while null (PDF not published). */
  href: string | null
  className?: string
}

/** The "Download CV" link. A click earns the CV trophy. */
export function CvLink({ href, className }: CvLinkProps) {
  if (!href) return null
  return (
    <SafeLink
      className={className ? `${styles.cvLink} ${className}` : styles.cvLink}
      href={href}
      internal={false}
      download={CV_DOWNLOAD_NAME}
      onClick={() => unlock(VisitorAchievement.downloadedCv)}
    >
      Download CV
    </SafeLink>
  )
}
