import type { Achievement, Education, Experience } from '../../../data/data.types'
import { achievementId, educationId, experienceId, projectId } from '../../../data/entry-ids'
import { routePaths } from '../../../routes/routes.paths'
import { EntryKind, type MomentEntry, type SpanEntry } from '../timeline.types'
import { parsePeriod } from './period'

/** Every job, the projects inside each job, and every degree. */
export function toSpanEntries(experience: Experience[], education: Education[]): SpanEntry[] {
  const work = experience.flatMap((job): SpanEntry[] => {
    const id = experienceId(job)
    const role: SpanEntry = {
      id,
      kind: EntryKind.work,
      title: job.role,
      place: job.company,
      period: job.period,
      ...parsePeriod(job.period),
      href: `${routePaths.experience}#${id}`,
      description: job.description?.[0],
      funNote: job.funNote,
    }
    const projects = (job.experienceProjects ?? []).map((project): SpanEntry => {
      const projectAnchor = projectId(project)
      return {
        id: projectAnchor,
        kind: EntryKind.work,
        title: project.company,
        place: job.company,
        partOf: id,
        period: project.period,
        ...parsePeriod(project.period),
        href: `${routePaths.experience}#${projectAnchor}`,
        description: project.description[0],
        funNote: project.funNote,
      }
    })
    return [role, ...projects]
  })

  const study = education.map((course): SpanEntry => {
    const id = educationId(course)
    return {
      id,
      kind: EntryKind.education,
      title: course.degree,
      place: course.institution,
      period: course.period,
      ...parsePeriod(course.period),
      href: `${routePaths.education}#${id}`,
      description: course.description[0],
      funNote: course.funNote,
    }
  })

  return [...work, ...study]
}

/** Achievements as single points; the Fun-mode ones only when asked for. */
export function toMomentEntries(achievements: Achievement[], includeFun: boolean): MomentEntry[] {
  return achievements
    .filter((achievement) => includeFun || !achievement.onlyShowInFunMode)
    .map((achievement) => {
      const id = achievementId(achievement)
      return {
        id,
        kind: EntryKind.achievement,
        year: achievement.year,
        title: achievement.title,
        description: achievement.description,
        href: `${routePaths.achievements}#${id}`,
      }
    })
}
