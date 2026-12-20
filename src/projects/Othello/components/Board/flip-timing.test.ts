import { describe, expect, it } from 'vitest'
import { BoardSize, FlipSpeed } from '../../othello.types'
import { idx } from '../../engine/board'
import { FLIP_TIMING, flipCascadeMs, flipChoreography } from './flip-timing'

const at = (row: number, col: number) => idx(row, col, BoardSize.standard)

describe('flipChoreography', () => {
  it('staggers by ring and turns about the axis across the capture', () => {
    const { stepMs } = FLIP_TIMING[FlipSpeed.fast]
    const meta = flipChoreography(
      [{ move: at(0, 3), flipped: [at(1, 3), at(2, 3)] }],
      BoardSize.standard,
      stepMs
    )
    expect(meta.get(at(1, 3))).toEqual({ ax: -1, ay: 0, delay: 0 })
    expect(meta.get(at(2, 3))).toEqual({ ax: -1, ay: 0, delay: stepMs })
  })

  it('is empty for a pass', () => {
    expect(flipChoreography([{ move: null, flipped: [] }], BoardSize.standard, 70).size).toBe(0)
  })

  it('cascades each of two moves from its own disc, the later winning a shared cell', () => {
    const { stepMs } = FLIP_TIMING[FlipSpeed.fast]
    const meta = flipChoreography(
      [
        { move: at(0, 3), flipped: [at(1, 3), at(2, 3)] },
        { move: at(2, 2), flipped: [at(2, 3)] },
      ],
      BoardSize.standard,
      stepMs
    )
    expect(meta.get(at(1, 3))?.delay).toBe(0)
    expect(meta.get(at(2, 3))).toEqual({ ax: -0, ay: 1, delay: 0 })
  })
})

describe('flipCascadeMs', () => {
  it('runs until the farthest disc finishes turning', () => {
    const { durationMs, stepMs } = FLIP_TIMING[FlipSpeed.slow]
    const flipped = [at(1, 3), at(2, 3), at(3, 3)]
    expect(flipCascadeMs([{ move: at(0, 3), flipped }], BoardSize.standard, FlipSpeed.slow)).toBe(
      2 * stepMs + durationMs
    )
  })

  it('is zero when nothing flipped', () => {
    expect(flipCascadeMs([], BoardSize.standard, FlipSpeed.slow)).toBe(0)
    expect(flipCascadeMs([{ move: null, flipped: [] }], BoardSize.standard, FlipSpeed.slow)).toBe(0)
  })
})
