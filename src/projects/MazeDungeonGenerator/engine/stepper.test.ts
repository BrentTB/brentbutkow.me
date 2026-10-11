import { describe, it, expect } from 'vitest'
import { StepGenerator, advance, drain } from './stepper'

function* countTo(n: number): StepGenerator {
  for (let index = 0; index < n; index++) yield
}

describe('stepper', () => {
  it('advances up to the limit and reports how many steps ran', () => {
    const steps = countTo(5)
    expect(advance(steps, 3)).toBe(3)
    expect(advance(steps, 3)).toBe(2)
    expect(advance(steps, 3)).toBe(0)
  })

  it('drains to the end', () => {
    expect(drain(countTo(7))).toBe(7)
    expect(drain(countTo(0))).toBe(0)
  })
})
