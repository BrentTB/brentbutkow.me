import type { Vec2 } from '../types'
import { unitToward } from './vec'

// Turns a unit `heading` toward the direction of `target` (from `pos`) by a capped
// rate, returning the new unit heading. A charge that re-steers with this curves to
// chase its prey instead of committing to a straight line a lazy sidestep beats — but
// the cap keeps it dodgeable: out-juke the turn or steer clear. `turnRate` is the
// responsiveness (higher = sharper curve); the easing matches moveChase's. Pure.
//
// Eases the ANGLE rather than lerping the two direction vectors. The vector lerp
// is degenerate at exactly 180°: the blend of two opposed unit vectors stays
// collinear with them, so normalising snaps it straight back and the heading can
// never come about. Anything asked to reverse on the spot — a ship sent back the
// way it came, an enemy whose target crosses directly behind it — would lock up
// pointing the wrong way forever.
export function steerToward(
  pos: Vec2,
  heading: Vec2,
  target: Vec2,
  turnRate: number,
  dt: number
): Vec2 {
  const desired = unitToward(pos, target)
  const current = Math.atan2(heading.y, heading.x)
  // Shortest signed way round to the desired angle, wrapped to (−π, π].
  const delta = Math.atan2(
    Math.sin(Math.atan2(desired.y, desired.x) - current),
    Math.cos(Math.atan2(desired.y, desired.x) - current)
  )
  const next = current + delta * (1 - Math.exp(-turnRate * dt))
  return { x: Math.cos(next), y: Math.sin(next) }
}
