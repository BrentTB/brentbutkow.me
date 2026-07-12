// Tiny aiming/steering kit shared by the house bots — everything works off the precomputed
// relative bearing, so bots stay close to what a QuantumScript program could express.

import type { BotInitInfo, RadarContact, SelfSense } from '../bot-controller'
import { detAtan2, detCos, detSin, normalizeAngle } from '../../engine/math/det-trig'
import { clamp } from '../../engine/math/vec'

/** A contact's absolute world angle from self (bearing is relative to our heading). */
export function absoluteBearing(self: SelfSense, contact: RadarContact): number {
  return normalizeAngle(self.heading + contact.bearing)
}

/** Signed gun rotation still needed to point at an absolute angle. */
export function gunOffsetTo(self: SelfSense, absoluteAngle: number): number {
  return normalizeAngle(absoluteAngle - self.gunHeading)
}

/**
 * Proportional steering: full turn rate until within `sharpness` radians, then ease in.
 * Returns a [-1, 1] turn/gunTurn intent.
 */
export function steerToward(angleOffset: number, sharpness: number): number {
  return clamp(angleOffset / sharpness, -1, 1)
}

/**
 * Absolute angle to aim the gun at, with one iteration of linear lead at the given bullet speed.
 * Good enough for fast light shots and a decent first guess for heavy ones.
 */
export function leadAim(self: SelfSense, target: RadarContact, bulletSpeed: number): number {
  const toTarget = absoluteBearing(self, target)
  const tx = self.x + detCos(toTarget) * target.distance
  const ty = self.y + detSin(toTarget) * target.distance
  const lead = target.distance / bulletSpeed
  const aimX = tx + detCos(target.heading) * target.speed * lead
  const aimY = ty + detSin(target.heading) * target.speed * lead
  return detAtan2(aimY - self.y, aimX - self.x)
}

/** True when the bot is within `margin` of any wall — walls stop a bot dead, so bots steer off them. */
export function nearWall(self: SelfSense, arena: BotInitInfo['arena'], margin: number): boolean {
  return (
    self.x < margin ||
    self.x > arena.width - margin ||
    self.y < margin ||
    self.y > arena.height - margin
  )
}

/** Signed body-relative offset to steer back toward the arena centre. */
export function offsetToCenter(self: SelfSense, arena: BotInitInfo['arena']): number {
  return normalizeAngle(
    detAtan2(arena.height / 2 - self.y, arena.width / 2 - self.x) - self.heading
  )
}
