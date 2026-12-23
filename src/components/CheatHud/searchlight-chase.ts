import { Point } from '../../cheats/track-mouse'

/** Where one searchlight is: how far it has strayed from its route, and whether it has someone. */
export type Chase = { locked: boolean; x: number; y: number }

/**
 * Both as shares of the light's radius. Losing you takes more than finding you does, so a light never
 * flickers at the edge.
 */
export const CATCH_SHARE = 0.5
export const LOSE_SHARE = 0.75

/** The light closes in faster the further behind it is, up to a top speed you can outrun. */
const FOLLOW_PER_SECOND = 5
export const TOP_SPEED = 420
/** How quickly a light that has lost you drifts back to its route. */
const RETURN_PER_SECOND = 1.4

/**
 * Moves a chase on by `seconds`, in place since it runs every frame. `route` is where the light's path
 * has it right now, and `target` is the mouse, or null when it is off the page.
 */
export function stepChase(
  chase: Chase,
  route: Point,
  target: Point | null,
  radius: number,
  seconds: number
) {
  const dx = target ? target.x - route.x - chase.x : Infinity
  const dy = target ? target.y - route.y - chase.y : Infinity
  const distance = Math.hypot(dx, dy)
  chase.locked = distance <= radius * (chase.locked ? LOSE_SHARE : CATCH_SHARE)
  if (!chase.locked) {
    const left = Math.exp(-RETURN_PER_SECOND * seconds)
    chase.x *= left
    chase.y *= left
    return
  }
  if (distance === 0) return
  const speed = Math.min(distance * FOLLOW_PER_SECOND, TOP_SPEED)
  const share = Math.min((speed * seconds) / distance, 1)
  chase.x += dx * share
  chase.y += dy * share
}
