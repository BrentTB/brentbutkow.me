import { EntryKind } from './timeline.types'

export const timelineCopy = {
  title: 'Timeline',
  intro: 'Everything from high school until now, mostly to scale.',
  today: 'Today',
  todayFun: 'You are here',
  showAll: 'Show everything',
  empty: 'Nothing to see here - everything is switched off.',
}

export const kindLabels: Record<EntryKind, string> = {
  [EntryKind.achievement]: 'Achievements',
  [EntryKind.work]: 'Work',
  [EntryKind.education]: 'Education',
}
