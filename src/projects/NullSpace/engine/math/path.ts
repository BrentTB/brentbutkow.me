import type { Vec2 } from '../types'

// Polyline helpers for player-drawn move orders. Plain Euclidean, not toroidal:
// a drawn path is captured in one continuous stroke and is always far shorter
// than a world half-width, so it never folds across the wrap seam.

// Total arc length of a polyline. 0 for a single point or an empty path.
export function pathLength(points: Vec2[]): number {
  let total = 0
  for (let i = 1; i < points.length; i += 1) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  return total
}

// Redistributes points evenly along the polyline so a frantic scribble and a
// slow smooth stroke of the same shape follow identically. Spacing widens if the
// path is long enough to blow `maxPoints` — the shape is kept whole and coarser
// rather than silently cut short.
export function resamplePath(points: Vec2[], spacing: number, maxPoints: number): Vec2[] {
  if (points.length < 2) return points.slice()
  const total = pathLength(points)
  if (total <= 0) return [points[0]]

  const step = Math.max(spacing, total / (maxPoints - 1))
  const out: Vec2[] = [points[0]]
  // Distance still to cover before the next emitted point.
  let carry = step

  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1]
    const to = points[i]
    let segLen = Math.hypot(to.x - from.x, to.y - from.y)
    if (segLen <= 0) continue
    const dirX = (to.x - from.x) / segLen
    const dirY = (to.y - from.y) / segLen
    let cursorX = from.x
    let cursorY = from.y
    while (segLen >= carry) {
      cursorX += dirX * carry
      cursorY += dirY * carry
      out.push({ x: cursorX, y: cursorY })
      segLen -= carry
      carry = step
    }
    carry -= segLen
  }

  // Always land exactly on the drawn endpoint — the player aimed at it.
  const last = points[points.length - 1]
  const tail = out[out.length - 1]
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > 0.0001) out.push(last)
  return out
}
