import type { Camera } from './camera'
import { worldToScreenPx, pinDprTransform } from './camera'
import { pathLength } from '../engine/math/path'
import { toroidalDelta } from '../engine/math/toroid'
import { heatColor } from './heat-color'
import type { Ship, Vec2 } from '../engine/types'

// Move-order rendering, all in CSS-pixel space. Ship origins come from
// worldToScreenPx so a path tracks the ship across a world seam — raw
// (pos − camera.x) ignores the torus and throws the line a full world
// off-screen the moment the ship wraps over the border.

// The live stroke while the player is drawing. Points are raw screen-space
// samples; they're re-anchored to the ship so the preview sits where the order
// will actually run, even though the camera moved during the draw.
export function drawPathPreview(
  ctx: CanvasRenderingContext2D,
  ship: Ship,
  camera: Camera,
  strokePoints: Vec2[]
): void {
  if (strokePoints.length < 2) return

  const { x: sx, y: sy } = worldToScreenPx(ship.pos, camera)
  const origin = strokePoints[0]
  const blocked = ship.orderCooldownRemaining > 0
  // The stroke is CSS px but heat is charged per world unit, so undo the zoom
  // to predict what this order will actually cost.
  const projectedHeat =
    ship.engineHeat +
    (pathLength(strokePoints) / camera.zoom) * ship.heatPerUnit * (ship.overheated ? 2 : 1)

  ctx.save()
  // Pin the DPR baseline so the line is immune to any transform a world-layer
  // renderer may have left on the context.
  pinDprTransform(ctx, camera)
  ctx.globalAlpha = blocked ? 0.25 : 0.85
  // Warms as the drawn length pushes heat toward the cap, so the cost of a long
  // sweep reads while you're still drawing it rather than after you commit.
  ctx.strokeStyle = blocked ? '#667788' : heatColor(projectedHeat, ship.overheated)
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(sx, sy)
  for (let i = 1; i < strokePoints.length; i += 1) {
    ctx.lineTo(sx + strokePoints[i].x - origin.x, sy + strokePoints[i].y - origin.y)
  }
  ctx.stroke()

  // Endpoint pip — where the ship will come to rest.
  const last = strokePoints[strokePoints.length - 1]
  ctx.globalAlpha = blocked ? 0.3 : 1
  ctx.beginPath()
  ctx.arc(sx + last.x - origin.x, sy + last.y - origin.y, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

// The committed order: a dashed line through the waypoints still ahead of the
// ship, so the player can see the course they set and how much of it is left.
export function drawMoveOrder(ctx: CanvasRenderingContext2D, ship: Ship, camera: Camera): void {
  const order = ship.moveOrder
  if (order === null || order.index >= order.points.length) return

  // Only the ship's position and the first waypoint go through the torus-aware
  // transform; the rest are walked as plain deltas from their predecessor, since
  // a drawn stroke is continuous and never folds across the seam internally.
  // That keeps the per-frame render path down to one transform, and it stops the
  // line tearing when a waypoint's nearest image sits on the far side of a wrap.
  const { x: sx, y: sy } = worldToScreenPx(ship.pos, camera)
  const lead = toroidalDelta(ship.pos, order.points[order.index])

  ctx.save()
  pinDprTransform(ctx, camera)
  ctx.globalAlpha = 0.4
  ctx.strokeStyle = ship.overheated ? '#ff8833' : '#6ae8f5'
  ctx.lineWidth = 1.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([6, 7])
  ctx.beginPath()
  ctx.moveTo(sx, sy)
  let x = sx + lead.x * camera.zoom
  let y = sy + lead.y * camera.zoom
  ctx.lineTo(x, y)
  for (let i = order.index + 1; i < order.points.length; i += 1) {
    x += (order.points[i].x - order.points[i - 1].x) * camera.zoom
    y += (order.points[i].y - order.points[i - 1].y) * camera.zoom
    ctx.lineTo(x, y)
  }
  ctx.stroke()

  // x/y now sit on the final waypoint — where the ship will come to rest.
  ctx.setLineDash([])
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  ctx.arc(x, y, 3.5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}
