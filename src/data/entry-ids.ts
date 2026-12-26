import type { Achievement, Education, Experience, ExperienceProject } from './data.types'

/** `Entelect, Amsterdam Office` → `entelect-amsterdam-office`. */
const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// The anchor each entry carries on its own page, so the timeline can link straight to the row.
export const experienceId = ({ company }: Pick<Experience, 'company'>): string => slug(company)
export const projectId = ({ company }: Pick<ExperienceProject, 'company'>): string => slug(company)
export const educationId = ({ institution }: Pick<Education, 'institution'>): string =>
  slug(institution)
export const achievementId = ({ year, title }: Pick<Achievement, 'year' | 'title'>): string =>
  `${year}-${slug(title)}`
