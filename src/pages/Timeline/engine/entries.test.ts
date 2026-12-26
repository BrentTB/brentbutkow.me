import { describe, expect, it } from 'vitest'
import { achievements } from '../../Achievements/data'
import { education } from '../../Education/data'
import { experience } from '../../Experience/data'
import { toMomentEntries, toSpanEntries } from './entries'

// Built from the real page data, so a period the timeline cannot read fails here, not on the site.
const spans = toSpanEntries(experience, education)

describe('timeline entries', () => {
  it('includes every job, project and degree', () => {
    const projects = experience.flatMap((job) => job.experienceProjects ?? [])
    expect(spans).toHaveLength(experience.length + projects.length + education.length)
  })

  it('ends every entry after it starts', () => {
    for (const { start, end } of spans) expect(end ?? Infinity).toBeGreaterThan(start)
  })

  it('gives every entry its own anchor', () => {
    const ids = [...spans, ...toMomentEntries(achievements, true)].map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps Fun-mode achievements out of Professional mode', () => {
    const funTitles = achievements.filter((a) => a.onlyShowInFunMode).map((a) => a.title)
    const titles = (includeFun: boolean) =>
      toMomentEntries(achievements, includeFun).map(({ title }) => title)
    expect(funTitles.length).toBeGreaterThan(0)
    expect(titles(true)).toEqual(expect.arrayContaining(funTitles))
    expect(titles(false).filter((title) => funTitles.includes(title))).toEqual([])
  })
})
