import { ExperienceCard } from './components/ExperienceCard'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import styles from './ExperiencePage.module.scss'
import { experience } from './data'
import { CvLink } from '../../components/CvLink/CvLink'
import { TimelineLink } from '../../components/TimelineLink/TimelineLink'
import { cvHref } from '../../data/cv'

export function ExperiencePage() {
  return (
    <PageLayout>
      <PageHeader title="Professional Experience">
        <TimelineLink />
        <CvLink href={cvHref} />
      </PageHeader>
      <div className={styles.list}>
        {experience.map((item, index) => (
          <ExperienceCard key={`${item.role}-${index}`} {...item} />
        ))}
      </div>
    </PageLayout>
  )
}
