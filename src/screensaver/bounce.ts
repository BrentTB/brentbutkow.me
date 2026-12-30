/** How far the logo can travel each way: the window less the logo itself. */
export type Room = { width: number; height: number }

export type Flight = {
  /** When, in ms from the start, the logo lands exactly in a corner. */
  cornerAtMs: number
  /** Which corner that is: the path is worked out for the top left one, then mirrored. */
  mirrorX: boolean
  mirrorY: boolean
}

export type LogoPosition = { x: number; y: number; bounces: number }

// Pixels a second. Far enough apart that the path doesn't settle into a visible loop.
const SPEED_X = 137
const SPEED_Y = 101

/** The corner hit comes somewhere in this window, so it is worth waiting for and never takes all day. */
export const CORNER_WINDOW_MS = { from: 30_000, to: 75_000 } as const

/** Folds an endless straight line back and forth across a span, the way bouncing off its ends does. */
function fold(distance: number, span: number): number {
  if (span <= 0) return 0
  const period = span * 2
  const along = ((distance % period) + period) % period
  return along <= span ? along : period - along
}

const wallsCrossed = (from: number, to: number, span: number): number =>
  span <= 0 ? 0 : Math.floor(to / span) - Math.floor(from / span)

/** Each call to `random` gives a number from 0 up to 1. */
export const planFlight = (random: () => number): Flight => ({
  cornerAtMs: CORNER_WINDOW_MS.from + random() * (CORNER_WINDOW_MS.to - CORNER_WINDOW_MS.from),
  mirrorX: random() < 0.5,
  mirrorY: random() < 0.5,
})

const mirror = (at: number, span: number): number => Math.max(0, span) - at

/**
 * Where the logo is at a moment. The path is worked out backwards from the corner it is due to hit, so
 * the hit is exact in a window of any size.
 */
export function logoAt(
  elapsedMs: number,
  { cornerAtMs, mirrorX, mirrorY }: Flight,
  room: Room
): LogoPosition {
  const seconds = (elapsedMs - cornerAtMs) / 1000
  const startSeconds = -cornerAtMs / 1000
  const x = fold(seconds * SPEED_X, room.width)
  const y = fold(seconds * SPEED_Y, room.height)
  return {
    x: mirrorX ? mirror(x, room.width) : x,
    y: mirrorY ? mirror(y, room.height) : y,
    bounces:
      wallsCrossed(startSeconds * SPEED_X, seconds * SPEED_X, room.width) +
      wallsCrossed(startSeconds * SPEED_Y, seconds * SPEED_Y, room.height),
  }
}
