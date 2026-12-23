import type { Debris } from '../debris/find-debris'

const SPEED = 0.28
const MIN_DRIVE_MS = 3400
const MAX_DRIVE_MS = 6500
/** How long text stays flat once the tank is off it. */
const LINGER_MS = 320
const SPRING_MS = 650

/** The part of the window the tank can be seen in, top and bottom. */
export type View = { top: number; bottom: number }

const middleOf = ({ top, height }: Debris): number => top + height / 2

/** Whether a tank standing on `ground` rolls over this piece. */
export const isInTheWay = (piece: Debris, ground: number, tankHeight: number): boolean =>
  piece.height <= tankHeight && middleOf(piece) <= ground && middleOf(piece) >= ground - tankHeight

/** Where the tracks run: along the line of text that puts the most in the tank's way. */
export function chooseGround(debris: Debris[], tankHeight: number, view: View): number {
  let best = view.top + (view.bottom - view.top + tankHeight) / 2
  let most = 0
  for (const ground of new Set(debris.map(({ top, height }) => Math.round(top + height)))) {
    if (ground - tankHeight < view.top || ground > view.bottom) continue
    const flattened = debris
      .filter((piece) => isInTheWay(piece, ground, tankHeight))
      .reduce((total, { width, height }) => total + width * height, 0)
    if (flattened > most) {
      most = flattened
      best = ground
    }
  }
  return best
}

export type Drive = { driveMs: number; total: number; pageWidth: number; tankWidth: number }

/** One pass, from just off the left edge to just off the right. */
export function planDrive(pageWidth: number, tankWidth: number): Drive {
  const time = (pageWidth + tankWidth) / SPEED
  const driveMs = Math.min(Math.max(time, MIN_DRIVE_MS), MAX_DRIVE_MS)
  return { driveMs, total: driveMs + LINGER_MS + SPRING_MS, pageWidth, tankWidth }
}

const UPRIGHT = 'scale(1, 1)'
const FLAT = 'scale(1.08, 0.1)'

/**
 * One piece's bad day: upright until the tracks reach it, flat until the tank is past, then a bounce
 * back up. `hullWidth` leaves out the barrel, which passes overhead.
 */
export function flatten(
  { left, width }: Debris,
  { driveMs, total, pageWidth, tankWidth }: Drive,
  hullWidth: number
): Keyframe[] {
  const msPerPixel = driveMs / (pageWidth + tankWidth)
  const start = Math.max(left, 0)
  const end = Math.min(left + width, pageWidth)
  const pressAt = (start + tankWidth - hullWidth) * msPerPixel
  const flatAt = pressAt + (end - start) * msPerPixel
  const releaseAt = (end + tankWidth) * msPerPixel + LINGER_MS
  const at = (ms: number) => Math.min(ms / total, 1)
  return [
    { transform: UPRIGHT, offset: 0 },
    { transform: UPRIGHT, offset: at(pressAt), easing: 'ease-in' },
    { transform: FLAT, offset: at(flatAt) },
    { transform: FLAT, offset: at(releaseAt), easing: 'ease-out' },
    {
      transform: 'scale(0.94, 1.4)',
      offset: at(releaseAt + SPRING_MS * 0.35),
      easing: 'ease-in-out',
    },
    {
      transform: 'scale(1.03, 0.8)',
      offset: at(releaseAt + SPRING_MS * 0.65),
      easing: 'ease-in-out',
    },
    { transform: UPRIGHT, offset: at(releaseAt + SPRING_MS) },
    { transform: UPRIGHT, offset: 1 },
  ]
}
