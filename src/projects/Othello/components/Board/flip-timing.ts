import { FlipSpeed } from '../../othello.types'
import { coordOf } from '../../engine/board'

/**
 * How the cascade is timed at each speed: how long one disc takes to turn, and the extra delay per
 * ring of distance from the placed disc so the flip travels outward as a wave. Fast is the snappy
 * default; slow lets you watch the whole line go over.
 */
export const FLIP_TIMING: Record<FlipSpeed, { durationMs: number; stepMs: number }> = {
  [FlipSpeed.fast]: { durationMs: 360, stepMs: 70 },
  [FlipSpeed.slow]: { durationMs: 720, stepMs: 150 },
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export type FlipMeta = {
  /** rotate3d axis in the board plane, perpendicular to the capture direction. */
  ax: number
  ay: number
  /** Milliseconds before this disc starts turning, so nearer discs flip first. */
  delay: number
}

const sign = (value: number) => (value > 0 ? 1 : value < 0 ? -1 : 0)

/** A move and the discs it turned over. `move` is null for a pass, which turns nothing. */
export type MoveFlips = {
  move: number | null
  flipped: readonly number[]
}

/**
 * The flip axis and stagger for every disc the given moves turned over, keyed by cell index. When
 * two moves land together (a move and its reply in one online update) each cascades from its own
 * disc, and a cell both captured takes the later move's turn.
 */
export function flipChoreography(
  moves: readonly MoveFlips[],
  size: number,
  stepMs: number
): Map<number, FlipMeta> {
  const meta = new Map<number, FlipMeta>()
  for (const { move, flipped } of moves) {
    if (move === null) continue
    const from = coordOf(move, size)
    for (const cell of flipped) {
      const to = coordOf(cell, size)
      const dr = to.row - from.row
      const dc = to.col - from.col
      // Axis perpendicular to the capture direction, in the board plane.
      const ax = -sign(dr)
      const ay = sign(dc)
      const ring = Math.max(Math.abs(dr), Math.abs(dc))
      meta.set(cell, { ax, ay, delay: (ring - 1) * stepMs })
    }
  }
  return meta
}

/** How long the cascade runs, from the moves landing to the last disc settling. */
export function flipCascadeMs(moves: readonly MoveFlips[], size: number, speed: FlipSpeed): number {
  const { durationMs, stepMs } = FLIP_TIMING[speed]
  let latest = -1
  flipChoreography(moves, size, stepMs).forEach(({ delay }) => {
    latest = Math.max(latest, delay)
  })
  return latest < 0 ? 0 : latest + durationMs
}
