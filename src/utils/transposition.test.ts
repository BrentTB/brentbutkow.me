import { describe, expect, it } from 'vitest'
import { Bound, answers, boundFor } from './transposition'

describe('boundFor', () => {
  it('reads a cut-off as a floor, a fail-low as a ceiling, and anything between as exact', () => {
    expect(boundFor(10, 0, 10)).toBe(Bound.atLeast)
    expect(boundFor(0, 0, 10)).toBe(Bound.atMost)
    expect(boundFor(-5, 0, 10)).toBe(Bound.atMost)
    expect(boundFor(5, 0, 10)).toBe(Bound.exact)
  })
})

describe('answers', () => {
  it('always trusts an exact score', () => {
    expect(answers({ score: 5, bound: Bound.exact }, -100, 100)).toBe(true)
  })

  it('trusts a floor only when it already reaches beta', () => {
    expect(answers({ score: 10, bound: Bound.atLeast }, 0, 10)).toBe(true)
    expect(answers({ score: 9, bound: Bound.atLeast }, 0, 10)).toBe(false)
  })

  it('trusts a ceiling only when it is already no better than alpha', () => {
    expect(answers({ score: 0, bound: Bound.atMost }, 0, 10)).toBe(true)
    expect(answers({ score: 1, bound: Bound.atMost }, 0, 10)).toBe(false)
  })
})
