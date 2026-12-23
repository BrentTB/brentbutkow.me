import { describe, expect, it } from 'vitest'
import { EntryKind, type MomentEntry, type SpanEntry } from '../timeline.types'
import {
  ANCHOR,
  CURL,
  END_GAP,
  QUIET_RUN_YEARS,
  QUIET_SCALE,
  ESTIMATED_LABEL_HEIGHT,
  TIP_HALF,
  TOP_PAD,
  layoutTimeline,
  viewOfYears,
  yearsCovered,
} from './layout'
import { monthIndex } from './period'

const PIXELS = 20
const GAP = 20
const NOW = monthIndex(2026, 6)

const span = (id: string, start: number, end: number | null): SpanEntry => ({
  id,
  kind: EntryKind.work,
  title: id,
  place: '',
  period: '',
  href: `#${id}`,
  start,
  end,
})
const moment = (id: string, year: number): MomentEntry => ({
  id,
  kind: EntryKind.achievement,
  title: id,
  href: `#${id}`,
  year,
})

const layout = (
  spans: SpanEntry[],
  moments: MomentEntry[] = [],
  overrides: Partial<Parameters<typeof layoutTimeline>[0]> = {}
) =>
  layoutTimeline({
    spans,
    moments,
    view: viewOfYears(2020, 2026, NOW),
    now: NOW,
    pixelsPerMonth: PIXELS,
    labelGap: GAP,
    heights: new Map(),
    singleColumn: false,
    ...overrides,
  })
const find = (result: ReturnType<typeof layout>, id: string) => {
  const placed = result.spans.find(({ entry }) => entry.id === id)
  if (!placed) throw new Error(`${id} was not placed`)
  return placed
}

const degree = span('degree', monthIndex(2020, 0), monthIndex(2024, 0))
const internship = span('internship', monthIndex(2022, 0), monthIndex(2022, 2))
const job = span('job', monthIndex(2025, 0), null)

describe('layoutTimeline', () => {
  it('draws every entry to the same scale', () => {
    const result = layout([degree, internship], [moment('early', 2021), moment('late', 2023)])
    const height = (id: string) => find(result, id).bottom - find(result, id).top
    expect(height('degree')).toBe(48 * PIXELS)
    expect(height('internship')).toBe(2 * PIXELS)
  })

  it('puts the newest years first', () => {
    const years = layout([]).years
    expect(years.map(({ year }) => year)).toEqual([2026, 2025, 2024, 2023, 2022, 2021, 2020])
    expect(years[0].top).toBe(TOP_PAD)
  })

  it('runs an entry that is still going up to the current month, with no closing curl', () => {
    const placed = find(layout([job]), 'job')
    expect(placed.top).toBe(TOP_PAD)
    expect(placed.openTop).toBe(true)
  })

  it('puts what happened during a longer entry in a lane outside it', () => {
    const result = layout([internship, degree, job])
    expect(find(result, 'degree').lane).toBe(0)
    expect(find(result, 'internship').lane).toBe(1)
    expect(find(result, 'job').lane).toBe(0)
  })

  it('points a long brace out where no shorter one is in the way', () => {
    const result = layout([degree, internship])
    const { tipY } = find(result, 'degree')
    const inner = find(result, 'internship')
    expect(tipY < inner.top || tipY > inner.bottom).toBe(true)
  })

  it('keeps every tip on its own brace even when labels are pushed far away', () => {
    const crowd = Array.from({ length: 6 }, (_, i) =>
      span(`short-${i}`, monthIndex(2022, i), monthIndex(2022, i + 2))
    )
    for (const { tipY, top, bottom } of layout(crowd).spans) {
      expect(tipY).toBeGreaterThanOrEqual(top + CURL)
      expect(tipY).toBeLessThanOrEqual(bottom - CURL)
    }
  })

  it('leaves a gap where one entry ends as the next begins', () => {
    const next = span('next', monthIndex(2024, 0), monthIndex(2025, 0))
    const result = layout([degree, next])
    const [earlier, later] = [find(result, 'degree'), find(result, 'next')]
    expect(later.lane).toBe(earlier.lane)
    expect(later.bottom).toBe(earlier.top)
    expect(earlier.braceTop - later.braceBottom).toBe(2 * END_GAP)
  })

  it('runs a job’s line out over the top of its projects', () => {
    const boss = span('boss', monthIndex(2024, 0), monthIndex(2025, 3))
    const project = {
      ...span('project', monthIndex(2024, 2), monthIndex(2025, 3)),
      partOf: boss.id,
    }
    const result = layout([boss, project])
    const [placedBoss, placedProject] = [find(result, 'boss'), find(result, 'project')]
    expect(placedBoss.heads).toBe(true)
    expect(placedProject.heads).toBe(false)
    expect(placedBoss.tipY).toBeLessThan(placedProject.braceTop)
    expect(placedBoss.labelTop).toBeLessThan(placedProject.labelTop)
    expect(find(layout([boss]), 'boss').heads).toBe(false)
  })

  it('stacks achievements from the same year without overlap, all tied to that year', () => {
    const { moments, years } = layout(
      [],
      ['a', 'b', 'c'].map((id) => moment(id, 2024))
    )
    const band = years.find(({ year }) => year === 2024)
    const middle = band && (band.top + band.bottom) / 2
    expect(moments.map(({ yearY }) => yearY)).toEqual([middle, middle, middle])
    expect(moments[1].labelTop - moments[0].labelTop).toBe(ESTIMATED_LABEL_HEIGHT + GAP)
    expect(moments[1].labelTop + ANCHOR).toBe(middle)
  })

  it('uses measured label heights', () => {
    const { moments } = layout([], [moment('tall', 2024), moment('next', 2024)], {
      heights: new Map([['tall', 200]]),
    })
    expect(moments[1].labelTop - moments[0].labelTop).toBe(200 + GAP)
  })

  it('packs jobs and achievements together when they share a column', () => {
    const result = layout([internship], [moment('prize', 2022)], { singleColumn: true })
    const distance = Math.abs(result.spans[0].labelTop - result.moments[0].labelTop)
    expect(distance).toBeGreaterThanOrEqual(ESTIMATED_LABEL_HEIGHT + GAP)
  })

  it('lets a label travel only along the clear part of its brace', () => {
    const result = layout([degree, internship])
    const { travel, top, bottom } = find(result, 'degree')
    const inner = find(result, 'internship')
    expect(travel).not.toBeNull()
    if (!travel) return
    expect(travel.top).toBeGreaterThanOrEqual(top)
    expect(travel.bottom).toBeLessThanOrEqual(bottom)
    expect(travel.bottom <= inner.top || travel.top >= inner.bottom).toBe(true)
    expect(inner.travel).toBeNull()
  })

  it('crops to the years asked for and leaves cropped braces open', () => {
    const result = layout([degree, internship, job], [moment('early', 2020), moment('in', 2022)], {
      view: viewOfYears(2022, 2022, NOW),
    })
    expect(result.spans.map(({ entry }) => entry.id).sort()).toEqual(['degree', 'internship'])
    expect(result.moments.map(({ entry }) => entry.id)).toEqual(['in'])
    const cropped = find(result, 'degree')
    expect([cropped.openTop, cropped.openBottom]).toEqual([true, true])
    expect(cropped.bottom - cropped.top).toBe(12 * PIXELS)
  })
})

describe('quiet years', () => {
  const school = span('school', monthIndex(2016, 0), monthIndex(2021, 0))
  const view = viewOfYears(2016, 2026, NOW)
  const fullYear = 12 * PIXELS
  const heightsByYear = (spans: SpanEntry[], moments: MomentEntry[]) =>
    new Map(
      layout(spans, moments, { view }).years.map(({ year, top, bottom }) => [year, bottom - top])
    )
  const busy = [2020, 2021, 2023, 2024, 2025, 2026].map((year) => moment(`prize-${year}`, year))

  it('squeezes a long run with a single entry, but not the year something happened', () => {
    const heights = heightsByYear([school], busy)
    for (const year of [2016, 2017, 2018, 2019]) {
      expect(heights.get(year)).toBe(fullYear * QUIET_SCALE)
    }
    expect(heights.get(2020)).toBe(fullYear)
  })

  it('leaves a short lull at full height', () => {
    expect(QUIET_RUN_YEARS).toBeGreaterThan(1)
    expect(heightsByYear([school], busy).get(2022)).toBe(fullYear)
  })

  it('keeps full height where two entries overlap', () => {
    const club = span('club', monthIndex(2017, 0), monthIndex(2019, 0))
    expect(heightsByYear([school, club], busy).get(2018)).toBe(fullYear)
  })

  it('keeps braces lined up with the squeezed years', () => {
    const result = layout([school], busy, { view })
    const last = result.years[result.years.length - 1]
    const placed = find(result, 'school')
    expect(placed.bottom).toBe(last.bottom)
    expect(placed.top).toBe(result.years.find(({ year }) => year === 2020)?.top)
  })
})

describe('short entries in squeezed years', () => {
  it('fits both curls and the tip inside the brace', () => {
    const result = layout([internship])
    expect(result.years.every(({ pixelsPerMonth }) => pixelsPerMonth < PIXELS)).toBe(true)
    const { braceTop, braceBottom, pinch, tipY } = find(result, 'internship')
    const curl = CURL * pinch
    const half = TIP_HALF * pinch
    expect(pinch).toBeGreaterThan(0)
    // Within a rounding error: a pinched brace fills its height exactly.
    expect(tipY - half).toBeGreaterThanOrEqual(braceTop + curl - 1e-9)
    expect(tipY + half).toBeLessThanOrEqual(braceBottom - curl + 1e-9)
  })
})

describe('yearsCovered', () => {
  it('runs from the first entry to the current year', () => {
    expect(yearsCovered([job], [moment('prize', 2023)], NOW)).toEqual([2023, 2024, 2025, 2026])
  })

  it('stays in December’s year at the end of December', () => {
    expect(yearsCovered([job], [], monthIndex(2026, 12)).at(-1)).toBe(2026)
  })
})
