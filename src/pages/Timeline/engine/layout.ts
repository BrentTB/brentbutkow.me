import type { MomentEntry, MonthRange, SpanEntry } from '../timeline.types'
import { packLabels } from './pack-labels'
import { MONTHS_PER_YEAR, monthIndex, yearOf } from './period'

/** Room above the newest month, for the "Today" marker. */
export const TOP_PAD = 36
const BOTTOM_PAD = 24
/** How far below a label's top edge its line or brace tip points: the middle of its title. */
export const ANCHOR = 13
/** The brace's curled end, and half the height of its tip. */
export const CURL = 8
export const TIP_HALF = 10
/** Clear space at a brace's closed ends, so one that ends where the next begins still reads as two. */
export const END_GAP = 4
/** How far under a job's line out the braces of its projects start. */
const UNDER_LINE = 9
/** The most of a brace's length that the space at either end may take. */
const MAX_TRIM = 0.15
/** A stretch as tall as this many full-scale months has empty column to fill, so its label carries the description too. */
const ROOMY_MONTHS = 15
/** This many years in a row with barely anything in them get squeezed, to a fraction of the usual height. */
export const QUIET_RUN_YEARS = 3
export const QUIET_SCALE = 0.25
/** A label needs at least this much spare travel before it is worth following the scroll. */
const MIN_TRAVEL = 60
/** Stand-in label height for the server render and the frame before labels are measured. */
export const ESTIMATED_LABEL_HEIGHT = 70

type PlacedSpan = {
  entry: SpanEntry
  /** 0 hugs the axis; anything that happened during a longer entry sits in a lane further out. */
  lane: number
  /** The exact stretch of time on the axis. */
  top: number
  bottom: number
  /** Where the brace is drawn: the same stretch, just short of its closed ends. */
  braceTop: number
  braceBottom: number
  /** 1 for a full-size brace; smaller flattens the curls and tip of one too short to hold them. */
  pinch: number
  /**
   * A job with projects showing. Its line leaves from its top end instead of a tip in the middle, so it
   * runs over its projects' braces rather than through them.
   */
  heads: boolean
  /** The range runs past the edge being drawn (still going, or cropped), so that end has no curl. */
  openTop: boolean
  openBottom: boolean
  labelTop: number
  /** Where the line out leaves the brace, always on the brace itself. */
  tipY: number
  roomy: boolean
  /** Where the label may travel as the page scrolls past; null when it stays put. */
  travel: { top: number; bottom: number } | null
}

type PlacedMoment = {
  entry: MomentEntry
  labelTop: number
  /** The middle of the achievement's year on the axis. */
  yearY: number
}

type YearBand = {
  year: number
  top: number
  bottom: number
  /** Smaller in a squeezed year. */
  pixelsPerMonth: number
}

export type TimelineLayout = {
  height: number
  axisBottom: number
  years: YearBand[]
  spans: PlacedSpan[]
  moments: PlacedMoment[]
}

type LayoutInput = {
  spans: SpanEntry[]
  moments: MomentEntry[]
  /** The stretch of time to draw. */
  view: MonthRange
  /** The end of the current month, where anything still going runs to. */
  now: number
  pixelsPerMonth: number
  /** The least space between one label and the next. */
  labelGap: number
  /** Measured label heights by entry id. */
  heights: ReadonlyMap<string, number>
  /** One label column for everything, instead of achievements having their own. */
  singleColumn: boolean
}

type LanedSpan = MonthRange & { entry: SpanEntry; lane: number }

const overlaps = (a: MonthRange, b: MonthRange): boolean => a.start < b.end && b.start < a.end

/** Longest first, each in the innermost lane outside every longer entry it overlaps. */
function assignLanes(spans: (MonthRange & { entry: SpanEntry })[]): LanedSpan[] {
  const placed: LanedSpan[] = []
  const longestFirst = [...spans].sort((a, b) => b.end - b.start - (a.end - a.start))
  for (const span of longestFirst) {
    const inside = placed.filter((other) => overlaps(other, span)).map((other) => other.lane)
    placed.push({ ...span, lane: Math.max(-1, ...inside) + 1 })
  }
  return placed
}

/**
 * The stretch of an entry with the fewest other braces between it and the labels, so its line out
 * crosses as little as possible. The longest wins a tie, then the most recent.
 */
function clearestStretch(span: LanedSpan, all: LanedSpan[]): MonthRange {
  const outer = all.filter((other) => other.lane > span.lane && overlaps(other, span))
  const crossings = (month: number) =>
    outer.filter((other) => other.start <= month && month < other.end).length

  let best: (MonthRange & { count: number }) | null = null
  let run = { start: span.start, end: span.start, count: crossings(span.start) }
  for (let month = span.start; month < span.end; month++) {
    const count = crossings(month)
    if (count !== run.count) run = { start: month, end: month, count }
    run.end = month + 1
    const length = run.end - run.start
    const bestLength = best ? best.end - best.start : 0
    if (!best || count < best.count || (count === best.count && length >= bestLength)) {
      best = { ...run }
    }
  }
  return best ?? span
}

/** Keeps a brace tip clear of the curls at both ends, or centred when there is no room to choose. */
const tipWithin = (y: number, top: number, bottom: number, pinch = 1): number => {
  const highest = top + (CURL + TIP_HALF) * pinch
  const lowest = bottom - (CURL + TIP_HALF) * pinch
  return highest > lowest ? (top + bottom) / 2 : Math.min(Math.max(y, highest), lowest)
}

/**
 * The years in long runs where at most one entry was going and nothing was achieved. Shorter lulls keep
 * the full scale, so nearby entries stay comparable.
 */
function quietYears(years: number[], spans: MonthRange[], moments: MomentEntry[]): Set<number> {
  const isQuiet = (year: number) => {
    const range = { start: monthIndex(year, 0), end: monthIndex(year + 1, 0) }
    return (
      spans.filter((span) => overlaps(span, range)).length <= 1 &&
      !moments.some((moment) => moment.year === year)
    )
  }
  const quiet = new Set<number>()
  let run: number[] = []
  for (const year of years) {
    run = isQuiet(year) ? [...run, year] : []
    if (run.length >= QUIET_RUN_YEARS) run.forEach((member) => quiet.add(member))
  }
  return quiet
}

/** Turns entries into pixel positions, newest at the top, to one scale apart from long quiet runs. */
export function layoutTimeline({
  spans,
  moments,
  view,
  now,
  pixelsPerMonth,
  labelGap,
  heights,
  singleColumn,
}: LayoutInput): TimelineLayout {
  const heightOf = (id: string) => heights.get(id) ?? ESTIMATED_LABEL_HEIGHT

  const visible = spans
    .map((entry) => ({
      entry,
      start: Math.max(entry.start, view.start),
      end: Math.min(entry.end ?? now, view.end),
    }))
    .filter((span) => span.start < span.end)
  const laned = assignLanes(visible)

  const newestYear = yearOf(view.end - 1)
  const shownYears = Array.from(
    { length: newestYear - yearOf(view.start) + 1 },
    (_, index) => newestYear - index
  )
  const quiet = quietYears(shownYears, visible, moments)
  const years: YearBand[] = []
  for (const year of shownYears) {
    const scale = quiet.has(year) ? pixelsPerMonth * QUIET_SCALE : pixelsPerMonth
    const top = years.length > 0 ? years[years.length - 1].bottom : TOP_PAD
    const months =
      Math.min(view.end, monthIndex(year + 1, 0)) - Math.max(view.start, monthIndex(year, 0))
    years.push({ year, top, bottom: top + months * scale, pixelsPerMonth: scale })
  }
  const yOf = (month: number) => {
    const band = years.find(({ year }) => year === yearOf(month))
    if (!band) return TOP_PAD
    return (
      band.bottom - (month - Math.max(view.start, monthIndex(band.year, 0))) * band.pixelsPerMonth
    )
  }

  const headIds = new Set(laned.map(({ entry }) => entry.partOf))
  const spanDrafts = laned.map((span) => {
    const { entry } = span
    const top = yOf(span.end)
    const bottom = yOf(span.start)
    const heads = headIds.has(entry.id)
    const openTop = entry.end === null || entry.end > view.end
    const openBottom = entry.start < view.start
    const underLine = laned.some(
      ({ entry: job, end }) => job.id === entry.partOf && end === span.end
    )
    const trim = (gap: number) => Math.min(gap, (bottom - top) * MAX_TRIM)
    const braceTop = top + trim((openTop ? 0 : END_GAP) + (underLine ? UNDER_LINE : 0))
    const braceBottom = bottom - trim(openBottom ? 0 : END_GAP)
    const pinch = Math.min(1, (braceBottom - braceTop) / (2 * CURL + 2 * TIP_HALF))

    const stretch = clearestStretch(span, laned)
    const middle = (yOf(stretch.end) + yOf(stretch.start)) / 2
    return {
      span,
      stretch,
      brace: { top, bottom, braceTop, braceBottom, pinch, heads, openTop, openBottom },
      desiredTop: (heads ? braceTop : middle) - ANCHOR,
      order: span.lane,
    }
  })
  const momentDrafts = moments.flatMap((entry) => {
    const band = years.find(({ year }) => year === entry.year)
    if (!band) return []
    const yearY = (band.top + band.bottom) / 2
    // Each asks for the same spot; packing spreads them evenly around it.
    return [{ entry, yearY, desiredTop: yearY - ANCHOR, order: 0 }]
  })

  const labelTops = new Map<string, number>()
  const travelLimits = new Map<string, { above: number; below: number }>()
  const pack = (labels: { id: string; desiredTop: number; order: number }[]) => {
    // On a tie the entry nearer the axis goes first, so a job sits above the projects inside it.
    const ordered = [...labels].sort((a, b) => a.desiredTop - b.desiredTop || a.order - b.order)
    const tops = packLabels(
      ordered.map(({ id, desiredTop }) => ({ desiredTop, height: heightOf(id) })),
      labelGap
    )
    ordered.forEach(({ id }, index) => {
      labelTops.set(id, tops[index])
      travelLimits.set(id, {
        above: index > 0 ? tops[index - 1] + heightOf(ordered[index - 1].id) + labelGap : 0,
        below: index < tops.length - 1 ? tops[index + 1] - labelGap : Infinity,
      })
    })
  }
  const spanLabels = spanDrafts.map(({ span, ...rest }) => ({ id: span.entry.id, ...rest }))
  const momentLabels = momentDrafts.map(({ entry, ...rest }) => ({ id: entry.id, ...rest }))
  if (singleColumn) {
    pack([...spanLabels, ...momentLabels])
  } else {
    pack(spanLabels)
    pack(momentLabels)
  }

  const topOf = (id: string) => labelTops.get(id) ?? 0

  const placedSpans = spanDrafts.map(({ span, stretch, brace }): PlacedSpan => {
    const { entry, lane } = span
    const { braceTop, braceBottom, pinch, heads } = brace
    const labelTop = topOf(entry.id)
    const limits = travelLimits.get(entry.id) ?? { above: 0, below: Infinity }
    const travelTop = Math.max(yOf(stretch.end) + CURL, limits.above)
    const travelBottom = Math.min(yOf(stretch.start) - CURL, limits.below)
    const canTravel = !heads && travelBottom - travelTop - heightOf(entry.id) >= MIN_TRAVEL
    return {
      entry,
      lane,
      ...brace,
      labelTop,
      tipY: heads
        ? braceTop
        : tipWithin(
            tipWithin(labelTop + ANCHOR, yOf(stretch.end), yOf(stretch.start)),
            braceTop,
            braceBottom,
            pinch
          ),
      roomy: yOf(stretch.start) - yOf(stretch.end) >= ROOMY_MONTHS * pixelsPerMonth,
      travel: canTravel ? { top: travelTop, bottom: travelBottom } : null,
    }
  })
  const placedMoments = momentDrafts.map(({ entry, yearY }) => ({
    entry,
    yearY,
    labelTop: topOf(entry.id),
  }))

  const byPosition = (a: { labelTop: number }, b: { labelTop: number }) => a.labelTop - b.labelTop
  const axisBottom = yOf(view.start)
  const labelBottoms = [...placedSpans, ...placedMoments].map(
    ({ entry, labelTop }) => labelTop + heightOf(entry.id)
  )
  return {
    height: Math.max(axisBottom, ...labelBottoms) + BOTTOM_PAD,
    axisBottom,
    years,
    spans: placedSpans.sort(byPosition),
    moments: placedMoments.sort(byPosition),
  }
}

/** The years a filter can offer: from the first thing that happened up to the current year. */
export function yearsCovered(spans: SpanEntry[], moments: MomentEntry[], now: number): number[] {
  const first = Math.min(
    ...spans.map(({ start }) => yearOf(start)),
    ...moments.map(({ year }) => year)
  )
  const last = yearOf(now - 1)
  return Array.from({ length: last - first + 1 }, (_, index) => first + index)
}

/** Whole years `from` to `to`, stopping at the current month. */
export function viewOfYears(from: number, to: number, now: number): MonthRange {
  return {
    start: from * MONTHS_PER_YEAR,
    end: Math.min((to + 1) * MONTHS_PER_YEAR, now),
  }
}
