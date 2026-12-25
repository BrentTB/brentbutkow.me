import { describe, expect, it } from 'vitest'
import { FLIPPED, ORIENTATIONS, TURNED } from './engine/pieces'
import { shape } from './engine/test-positions'
import { aimAt, clampSpot, respin } from './aim'

const SIZE = 20
const domino = shape('00')
const long = shape('00000')
const never = () => false

describe('aimAt', () => {
  it('centres the piece on the pointer', () => {
    expect(aimAt({ x: 6, y: 5.5 }, domino, SIZE, never)).toEqual({ x: 5, y: 5 })
  })

  it('snaps to a legal spot next door, and stays put when the only one is further off', () => {
    const only = (x: number, y: number) => (spot: { x: number; y: number }) =>
      spot.x === x && spot.y === y
    expect(aimAt({ x: 6, y: 5.5 }, domino, SIZE, only(6, 5))).toEqual({ x: 6, y: 5 })
    expect(aimAt({ x: 6, y: 5.5 }, domino, SIZE, only(8, 5))).toEqual({ x: 5, y: 5 })
  })

  it('does not move off a spot that already fits', () => {
    expect(aimAt({ x: 6.4, y: 5.5 }, domino, SIZE, () => true)).toEqual({ x: 5, y: 5 })
  })

  it('keeps the whole piece on the board when the pointer is past the edge', () => {
    expect(aimAt({ x: 40, y: -9 }, long, SIZE, never)).toEqual({ x: SIZE - 5, y: 0 })
  })
})

describe('respin', () => {
  it('keeps the middle in place and the piece on the board', () => {
    expect(respin({ x: 5, y: 5 }, long, TURNED[long], SIZE)).toEqual({ x: 7, y: 3 })
    const edge = clampSpot({ x: SIZE, y: SIZE }, long, SIZE)
    const spun = respin(edge, long, TURNED[long], SIZE)
    expect(spun.y + ORIENTATIONS[TURNED[long]].height).toBeLessThanOrEqual(SIZE)
  })

  it('does not drift over four turns or two flips', () => {
    const piece = shape('000/0..')
    let spot = { x: 8, y: 8 }
    let orientation = piece
    for (let turn = 0; turn < 4; turn++) {
      spot = respin(spot, orientation, TURNED[orientation], SIZE)
      orientation = TURNED[orientation]
    }
    expect(spot).toEqual({ x: 8, y: 8 })
    expect(respin(spot, piece, FLIPPED[piece], SIZE)).toEqual(spot)
  })
})
