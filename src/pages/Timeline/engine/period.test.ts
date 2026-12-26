import { describe, expect, it } from 'vitest'
import { monthIndex, parsePeriod, yearOf } from './period'

describe('parsePeriod', () => {
  it('covers the whole of the month it ends in', () => {
    expect(parsePeriod('Jan 2025 - Mar 2026')).toEqual({
      start: monthIndex(2025, 0),
      end: monthIndex(2026, 3),
    })
  })

  it('covers whole years when no months are given', () => {
    expect(parsePeriod('2021 - 2024')).toEqual({
      start: monthIndex(2021, 0),
      end: monthIndex(2025, 0),
    })
  })

  it('ignores a trailing note', () => {
    expect(parsePeriod('Jan 2024 - Feb 2024 (7 weeks)')).toEqual(parsePeriod('Jan 2024 - Feb 2024'))
  })

  it('has no end while still going', () => {
    expect(parsePeriod('Apr 2026 - Present').end).toBeNull()
  })

  it.each(['2021', 'Smarch 2021 - Present', 'Foo 2021 - Present', 'soon'])(
    'refuses "%s" instead of guessing',
    (period) => {
      expect(() => parsePeriod(period)).toThrow(period)
    }
  )
})

describe('yearOf', () => {
  it('keeps December in its own year', () => {
    expect(yearOf(monthIndex(2024, 11))).toBe(2024)
    expect(yearOf(monthIndex(2024, 12))).toBe(2025)
  })
})
