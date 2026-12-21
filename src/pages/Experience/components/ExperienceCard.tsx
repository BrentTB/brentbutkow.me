import { useState } from 'react'
import { Experience } from '../../../data/data.types'
import { DetailCard } from '../../../components/cards/DetailCard'
import styles from './ExperienceCard.module.scss'

const PILLS_TO_SHOW = 4

export function ExperienceCard({
  role,
  company,
  companyLink,
  period,
  description,
  skills,
  experienceProjects,
  funNote,
}: Experience) {
  const [showProjects, setShowProjects] = useState(false)
  const hasProjects = experienceProjects && experienceProjects.length > 0

  return (
    <div className={styles.experienceWrapper}>
      <DetailCard
        title={role}
        subtitle={company}
        subtitleLink={companyLink}
        period={period}
        descriptions={description ?? []}
        funNote={funNote}
        pills={skills}
        pillsLimit={PILLS_TO_SHOW}
      >
        {hasProjects && (
          <button
            className={styles.toggleButton}
            onClick={() => setShowProjects(!showProjects)}
            aria-expanded={showProjects}
            aria-controls="experience-projects"
          >
            {showProjects ? '▼' : '▶'} {experienceProjects.length}{' '}
            {experienceProjects.length === 1 ? 'Project' : 'Projects'}
          </button>
        )}
      </DetailCard>

      {hasProjects && (
        <div
          className={`${styles.projectsContainer} ${showProjects ? styles.expanded : styles.collapsed}`}
        >
          {experienceProjects.map((project, index) => (
            <div key={`${project.company}-${index}`}>
              <DetailCard
                title={project.company}
                subtitle=""
                period={project.period}
                descriptions={project.description}
                funNote={project.funNote}
                pills={project.skills}
                pillsLimit={PILLS_TO_SHOW}
                nested
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
