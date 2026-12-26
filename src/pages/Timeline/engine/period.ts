export const MONTHS_PER_YEAR = 12

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const DATE = '(?:([A-Z][a-z]{2}) )?(\\d{4})'
const PERIOD = new RegExp(`^${DATE} - (?:${DATE}|(Present))(?: \\(.*\\))?$`)

export const monthIndex = (year: number, month: number): number => year * MONTHS_PER_YEAR + month

export const yearOf = (month: number): number => Math.floor(month / MONTHS_PER_YEAR)

function namedMonth(name: string, period: string): number {
  const month = MONTH_NAMES.indexOf(name)
  if (month < 0) throw new Error(`timeline: unknown month "${name}" in period "${period}"`)
  return month
}

/**
 * Reads the period a page displays (`Jan 2025 - Mar 2026`, `2021 - 2024`, `Apr 2026 - Present`) into
 * months. A bare year covers all of it. `end` is exclusive, and null for Present.
 */
export function parsePeriod(period: string): { start: number; end: number | null } {
  const match = PERIOD.exec(period)
  if (!match) throw new Error(`timeline: cannot read period "${period}"`)
  const [, startMonth, startYear, endMonth, endYear, present] = match
  const start = monthIndex(Number(startYear), startMonth ? namedMonth(startMonth, period) : 0)
  if (present) return { start, end: null }
  const lastMonth = endMonth ? namedMonth(endMonth, period) : MONTHS_PER_YEAR - 1
  return { start, end: monthIndex(Number(endYear), lastMonth) + 1 }
}
