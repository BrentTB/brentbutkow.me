import { describe, expect, it } from 'vitest'
import {
  ALL_PIECES,
  FLIPPED,
  ORIENTATIONS,
  ORIENTATIONS_OF,
  PIECE_COUNT,
  PIECE_SIZES,
  SINGLE_SQUARE,
  TOTAL_SQUARES,
  TURNED,
  hasPiece,
  squaresIn,
  withoutPiece,
} from './pieces'

/** Draws an orientation the way the piece list is written. */
const draw = (index: number): string => {
  const { cells, width, height } = ORIENTATIONS[index]
  const filled = new Set(cells.map(([x, y]) => `${x},${y}`))
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => (filled.has(`${x},${y}`) ? '0' : '.')).join('')
  ).join('/')
}

describe('the orientation table', () => {
  it('has 91 orientations of 21 pieces, no two alike', () => {
    expect(PIECE_COUNT).toBe(21)
    expect(ORIENTATIONS).toHaveLength(91)
    expect(new Set(ORIENTATIONS.map((_, index) => draw(index))).size).toBe(91)
    expect(TOTAL_SQUARES).toBe(89)
  })

  it('keeps its order, which recorded moves depend on', () => {
    expect(ORIENTATIONS.map((_, index) => draw(index)).join(' ')).toMatchInlineSnapshot(
      `"0 00 0/0 000 0/0/0 00/0. 00/.0 .0/00 0./00 0000 0/0/0/0 000/0.. 00/.0/.0 ..0/000 0./0./00 000/..0 .0/.0/00 0../000 00/0./0. 000/.0. .0/00/.0 .0./000 0./00/0. 00/00 00./.00 .0/00/0. .00/00. 0./00/.0 .00/00./.0. .0./000/..0 .0./.00/00. 0../000/.0. 00./.00/.0. ..0/000/.0. .0./00./.00 .0./000/0.. 00000 0/0/0/0/0 0000/0... 00/.0/.0/.0 ...0/0000 0./0./0./00 0000/...0 .0/.0/.0/00 0.../0000 00/0./0./0. 000./..00 .0/.0/00/0. 00../.000 .0/00/0./0. .000/00.. 0./00/.0/.0 ..00/000. 0./0./00/.0 000/00. 00/00/.0 .00/000 0./00/00 000/.00 .0/00/00 00./000 00/00/0. 000/.0./.0. ..0/000/..0 .0./.0./000 0../000/0.. 000/0.0 00/.0/00 0.0/000 00/0./00 000/0../0.. 000/..0/..0 ..0/..0/000 0../0../000 0../00./.00 .00/00./0.. 00./.00/..0 ..0/.00/00. .0./000/.0. 0000/.0.. .0/00/.0/.0 ..0./0000 0./0./00/0. 0000/..0. .0/.0/00/.0 .0../0000 0./00/0./0. 00./.0./.00 ..0/000/0.. .00/.0./00. 0../000/..0"`
    )
  })

  it('files every orientation under its own piece', () => {
    ORIENTATIONS_OF.forEach((orientations, piece) => {
      for (const index of orientations) {
        expect(ORIENTATIONS[index].piece).toBe(piece)
        expect(ORIENTATIONS[index].cells).toHaveLength(PIECE_SIZES[piece])
      }
    })
    expect(ORIENTATIONS_OF.flat()).toHaveLength(ORIENTATIONS.length)
  })
})

describe('turning and flipping', () => {
  it('comes back round after four turns or two flips, always as the same piece', () => {
    ORIENTATIONS.forEach(({ piece }, index) => {
      expect(TURNED[TURNED[TURNED[TURNED[index]]]]).toBe(index)
      expect(FLIPPED[FLIPPED[index]]).toBe(index)
      expect(ORIENTATIONS[TURNED[index]].piece).toBe(piece)
      expect(ORIENTATIONS[FLIPPED[index]].piece).toBe(piece)
    })
  })

  it('turns clockwise and flips left to right', () => {
    const find = (drawing: string) => ORIENTATIONS.findIndex((_, index) => draw(index) === drawing)
    expect(draw(TURNED[find('000/0..')])).toBe('00/.0/.0')
    expect(draw(FLIPPED[find('000/0..')])).toBe('000/..0')
  })
})

describe('sets of pieces', () => {
  it('takes one piece out and counts the squares left', () => {
    const rest = withoutPiece(ALL_PIECES, SINGLE_SQUARE)
    expect(hasPiece(ALL_PIECES, SINGLE_SQUARE)).toBe(true)
    expect(hasPiece(rest, SINGLE_SQUARE)).toBe(false)
    expect(squaresIn(ALL_PIECES)).toBe(TOTAL_SQUARES)
    expect(squaresIn(rest)).toBe(TOTAL_SQUARES - 1)
  })
})
