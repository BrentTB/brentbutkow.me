// `git log`, `git show` and `git blame`: a career as commits. The dates, notes and skills come from the
// Experience page, so only the commit messages are written here.

import { wrapText } from '../../../../utils/wrap-text'
import { contactPlatforms } from '../../../ContactMe/data'
import { experience } from '../../../Experience/data'

type Source = { period: string; funNote?: string; skills?: string[] }

type Commit = {
  hash: string
  subject: string
  date: string
  body?: string
  /** The lines it added to the skills file. */
  added: string[]
}

const NAME = 'Brent Butkow'
const EMAIL = contactPlatforms.find(({ platform }) => platform === 'Email')?.shownName ?? ''
const AUTHOR = `${NAME} <${EMAIL}>`
const SKILLS_FILE = 'skills.txt'
const HASH_LENGTH = 7
const BODY_WIDTH = 60
const INDENT = '    '

const jobs: Source[] = experience.flatMap((job) => [job, ...(job.experienceProjects ?? [])])

// Keyed by each entry's period, which is what tells two jobs at one company apart. Newest first.
const MESSAGES: { period: string; subject: string }[] = [
  { period: 'Apr 2026 - Present', subject: 'feat: join Foodcomply' },
  { period: 'Jun 2025 - Dec 2025', subject: 'feat: build a game engine on company time' },
  { period: 'Mar 2025 - Mar 2026', subject: 'perf: cut cloud costs by up to 50%' },
  { period: 'Jan 2025 - Mar 2025', subject: 'feat: add comic book shop' },
  { period: 'Jan 2024 - Feb 2024 (7 weeks)', subject: 'feat: add doorbell' },
  { period: 'Jan 2023 - Feb 2023 (6 weeks)', subject: 'feat: put my graphs on a TV' },
  {
    period: 'Feb 2021 - Apr 2021 (13 weeks)',
    subject: 'feat: add chatbot, before it was cool',
  },
]

// FNV-1a: the same message always gets the same hash.
function hashOf(text: string): string {
  let hash = 0x811c9dc5
  for (const character of text) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0').slice(0, HASH_LENGTH)
}

export const commits: Commit[] = MESSAGES.map(({ period, subject }) => {
  const source = jobs.find((job) => job.period === period)
  if (!source) throw new Error(`git-log: no job on the site has the period "${period}"`)
  return {
    hash: hashOf(subject),
    subject,
    date: period.split(' - ')[0],
    body: source.funNote,
    added: source.skills ?? [],
  }
})

const indent = (text: string): string[] =>
  wrapText(text, BODY_WIDTH).map((line) => `${INDENT}${line}`)

function header({ hash, date, subject, body }: Commit): string[] {
  const head = hash === commits[0].hash ? ' (HEAD -> main)' : ''
  return [
    `commit ${hash}${head}`,
    `Author: ${AUTHOR}`,
    `Date:   ${date}`,
    '',
    `${INDENT}${subject}`,
    ...(body ? ['', ...indent(`> ${body}`)] : []),
  ]
}

export const gitLog = (oneLine: boolean): string[] =>
  oneLine
    ? commits.map(({ hash, subject }) => `${hash} ${subject}`)
    : commits.flatMap((commit, index) => (index === 0 ? header(commit) : ['', ...header(commit)]))

const SHORTEST_HASH = 4

/** Reads `HEAD`, `HEAD~2` or the start of a hash. */
function findCommit(ref: string): Commit | undefined {
  const fromHead = /^HEAD(?:~(\d*))?$/i.exec(ref)
  if (fromHead) {
    const back = fromHead[1] === undefined ? 0 : Number(fromHead[1] || 1)
    return commits[back]
  }
  return ref.length >= SHORTEST_HASH
    ? commits.find(({ hash }) => hash.startsWith(ref.toLowerCase()))
    : undefined
}

export function gitShow(ref = 'HEAD'): string[] | null {
  const commit = findCommit(ref)
  if (!commit) return null
  return [
    ...header(commit),
    '',
    `diff --git a/${SKILLS_FILE} b/${SKILLS_FILE}`,
    ...commit.added.map((skill) => `+ ${skill}`),
  ]
}

/** Every line of the skills file, beside the commit that first brought it in. */
export function gitBlame(file = SKILLS_FILE): string[] | null {
  if (file !== SKILLS_FILE) return null
  const seen = new Map<string, Commit>()
  for (const commit of [...commits].reverse()) {
    for (const line of commit.added) if (!seen.has(line)) seen.set(line, commit)
  }
  const dateWidth = Math.max(...commits.map(({ date }) => date.length))
  return [...seen].map(
    ([line, { hash, date }]) => `${hash} (${NAME} ${date.padEnd(dateWidth)}) ${line}`
  )
}
