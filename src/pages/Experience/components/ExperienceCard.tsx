import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Experience } from '../../../data/data.types'
import { experienceId, projectId } from '../../../data/entry-ids'
import { useIsHydrating } from '../../../utils/useStoredState'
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
  const { hash } = useLocation()
  const hydrating = useIsHydrating()
  const hasProjects = experienceProjects && experienceProjects.length > 0
  // A link straight to a project opens the list it is in. The prerendered page has no hash to go by.
  const linkedToProject =
    !hydrating && !!experienceProjects?.some((project) => hash === `#${projectId(project)}`)
  const [chosenShow, setChosenShow] = useState<boolean | null>(null)
  const showProjects = chosenShow ?? linkedToProject

  return (
    <div className={styles.experienceWrapper}>
      <DetailCard
        id={experienceId({ company })}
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
            onClick={() => setChosenShow(!showProjects)}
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
                id={projectId(project)}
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
