import { EducationCard } from './components/EducationCard'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import styles from './EducationPage.module.scss'
import { TimelineLink } from '../../components/TimelineLink/TimelineLink'
import { education } from './data'

export function EducationPage() {
  return (
    <PageLayout>
      <PageHeader title="Education & Learning">
        <TimelineLink />
      </PageHeader>
      <div className={styles.list}>
        {education.map((item) => (
          <EducationCard key={`${item.institution}-${item.degree}`} {...item} />
        ))}
      </div>
    </PageLayout>
  )
}
