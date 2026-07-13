import { describe, expect, it } from 'vitest'
import { QtsTape } from './tape'

describe('QtsTape', () => {
  it('reads unwritten cells as 0 and supports negative indexes', () => {
    const tape = new QtsTape(10)
    expect(tape.read(42n)).toBe(0n)
    expect(tape.write(-3n, 7n)).toBe(true)
    expect(tape.read(-3n)).toBe(7n)
  })

  it('caps distinct written cells but always allows rewrites', () => {
    const tape = new QtsTape(2)
    expect(tape.write(1n, 1n)).toBe(true)
    expect(tape.write(2n, 2n)).toBe(true)
    expect(tape.write(3n, 3n)).toBe(false)
    expect(tape.write(1n, 99n)).toBe(true)
    expect(tape.read(1n)).toBe(99n)
    expect(tape.size).toBe(2)
  })

  it('lists entries sorted by index, honoring the limit', () => {
    const tape = new QtsTape(10)
    tape.write(5n, 50n)
    tape.write(-1n, -10n)
    tape.write(2n, 20n)
    expect(tape.entries()).toEqual([
      { index: -1n, value: -10n },
      { index: 2n, value: 20n },
      { index: 5n, value: 50n },
    ])
    expect(tape.entries(2)).toHaveLength(2)
  })
})
