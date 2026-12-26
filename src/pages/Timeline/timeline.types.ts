export const EntryKind = {
  work: 'work',
  education: 'education',
  achievement: 'achievement',
} as const
export type EntryKind = (typeof EntryKind)[keyof typeof EntryKind]

/**
 * A stretch of time in whole months, counted from year 0 (`year * 12 + month`). `end` is exclusive, so
 * a job listed as ending in March covers all of March.
 */
export type MonthRange = {
  start: number
  end: number
}

type EntryBase = {
  id: string
  title: string
  href: string
  description?: string
}

/** Something that lasted: a job, a project inside a job, or a degree. */
export type SpanEntry = EntryBase & {
  kind: typeof EntryKind.work | typeof EntryKind.education
  place: string
  period: string
  start: number
  /** Null while it is still going. */
  end: number | null
  /** The id of the job a project was part of. */
  partOf?: string
  funNote?: string
}

/** Something that happened once. The data only records the year. */
export type MomentEntry = EntryBase & {
  kind: typeof EntryKind.achievement
  year: number
}
