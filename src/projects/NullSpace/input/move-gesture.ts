import { PATH } from '../data'
import { pathLength, resamplePath } from '../engine/math/path'
import type { Vec2 } from '../engine/types'

// Move-order gesture decoding — pure functions over an explicit gesture value,
// so the press/draw/release feel is testable without React or a canvas.

// Press within this world radius of the ship to "grab" it and start drawing a
// path, instead of using the selected ability.
const GRAB_RADIUS_WORLD = 60
// The stroke must cover this much screen distance (CSS px) to register as a
// path — a release below it falls through to a normal ability tap, so enemies
// near the ship stay targetable.
const MIN_DRAW_PX = 14

// An in-progress ship grab: the screen-space (CSS px) stroke so far, plus the
// world position of the press, replayed as an ability tap when the release
// isn't a real draw.
export type MoveGesture = {
  points: Vec2[]
  pressWorld: Vec2
}

// A press grabs the ship when it lands within the grab radius; otherwise null
// and the press falls through to ability handling.
export function tryGrabShip(worldPos: Vec2, shipPos: Vec2, screenPos: Vec2): MoveGesture | null {
  const dx = worldPos.x - shipPos.x
  const dy = worldPos.y - shipPos.y
  if (dx * dx + dy * dy > GRAB_RADIUS_WORLD * GRAB_RADIUS_WORLD) return null
  return { points: [screenPos], pressWorld: worldPos }
}

export function moveGesture(gesture: MoveGesture, screenPos: Vec2): MoveGesture {
  return { ...gesture, points: [...gesture.points, screenPos] }
}

// Release of a grab → the drawn path in world space, or — when the stroke
// barely moved — an ability tap at the original press point so enemies sitting
// on the ship stay targetable.
//
// The path is built from screen-space offsets against the press point and only
// then anchored to the ship, because the camera chases the ship: sampling world
// positions directly would smear the shape by however far the ship travelled
// mid-draw. Anchoring at release reproduces exactly what was drawn on screen.
export function releaseGesture(
  gesture: MoveGesture,
  shipPos: Vec2,
  zoom: number
): { path: Vec2[] } | { tapWorld: Vec2 } {
  // Measured along the stroke, not press-to-release: a circle ends where it
  // started, and calling that a tap would swallow the gesture.
  if (pathLength(gesture.points) < MIN_DRAW_PX) return { tapWorld: gesture.pressWorld }
  // A canvas that hasn't been laid out yet measures 0×0, and the zoom derived
  // from it is 0 or NaN. Dividing by that turns the whole path non-finite, and a
  // non-finite waypoint would poison the ship's position for the rest of the run
  // (every later delta off a NaN coordinate is also NaN). Fall through to a tap.
  if (!Number.isFinite(zoom) || zoom <= 0) return { tapWorld: gesture.pressWorld }

  const origin = gesture.points[0]
  const world = gesture.points.map((p) => ({
    x: shipPos.x + (p.x - origin.x) / zoom,
    y: shipPos.y + (p.y - origin.y) / zoom,
  }))
  return { path: resamplePath(world, PATH.resampleSpacing, PATH.maxPoints) }
}
