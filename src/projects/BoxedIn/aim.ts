import { ORIENTATIONS } from './engine/pieces'

/** The cell under the top left of a piece's bounding box, as column and row. */
export type Spot = { x: number; y: number }

/** How far, in squares, a piece will move from the pointer to somewhere it fits. */
const SNAP_REACH = 1.3

/** Slides a spot back so the whole piece is on the board. */
export function clampSpot({ x, y }: Spot, orientation: number, size: number): Spot {
  const { width, height } = ORIENTATIONS[orientation]
  return {
    x: Math.max(0, Math.min(size - width, x)),
    y: Math.max(0, Math.min(size - height, y)),
  }
}

/**
 * Where a piece centred on `point` lands. It goes to the nearest square, unless it does not fit there
 * and does fit within reach.
 */
export function aimAt(
  point: Spot,
  orientation: number,
  size: number,
  fits: (spot: Spot) => boolean
): Spot {
  const { width, height } = ORIENTATIONS[orientation]
  const left = point.x - width / 2
  const top = point.y - height / 2
  const under = clampSpot({ x: Math.round(left), y: Math.round(top) }, orientation, size)
  if (fits(under)) return under

  let nearest = under
  let shortest = SNAP_REACH
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const spot = { x: under.x + dx, y: under.y + dy }
      const distance = Math.hypot(spot.x - left, spot.y - top)
      if (distance < shortest && fits(spot)) {
        nearest = spot
        shortest = distance
      }
    }
  }
  return nearest
}

/**
 * Where a piece sits after turning or flipping: about the same middle, so it does not jump. Half squares are
 * dropped rather than rounded, which would walk the piece across the board as it turns.
 */
export function respin(spot: Spot, from: number, to: number, size: number): Spot {
  const before = ORIENTATIONS[from]
  const after = ORIENTATIONS[to]
  return clampSpot(
    {
      x: spot.x + Math.trunc((before.width - after.width) / 2),
      y: spot.y + Math.trunc((before.height - after.height) / 2),
    },
    to,
    size
  )
}
