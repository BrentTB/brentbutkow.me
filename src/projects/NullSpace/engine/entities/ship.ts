import { ANIMATION, DAMAGE_IFRAME, DODGE, IDLE_SWAY, PATH, SHIELD_COOLDOWN } from '../../data'
import { steerToward } from '../math/steering'
import { pathLength } from '../math/path'
import { toroidalDelta } from '../math/toroid'
import { createParticle } from './entity-creator'
import { ESCAPE_MODE } from '../spaceMetalAbilities/escape-mode'
import { EscapeModePhase } from '../types'
import type { Particle, Ship, Vec2 } from '../types'

// Commits a drawn path as the ship's move order. No-op while the drive is on
// cooldown. Heat scales with path LENGTH — doubled while overheated — so one
// long sweep and a burst of short hops cost the same per unit travelled and
// there's no cheap way to cross the map. Overheating is a heavy tax, never a
// lockout: you can always order a short hop out of trouble.
export function issueMoveOrder(ship: Ship, points: Vec2[]): Ship {
  if (ship.orderCooldownRemaining > 0 || points.length < 2) return ship
  const heatMult = ship.overheated ? 2 : 1
  const heat = Math.min(1, ship.engineHeat + pathLength(points) * ship.heatPerUnit * heatMult)
  return {
    ...ship,
    moveOrder: { points, index: 0 },
    // A fresh order overrides a dodge kick still in flight — the player's
    // intent always wins over the ship's reflex.
    burstVel: { x: 0, y: 0 },
    orderCooldownRemaining: ship.orderCooldown,
    engineHeat: heat,
    // Stay overheated until heat cools below the re-engage threshold (cleared
    // in tickEngineHeat) — a penalty order never lifts the lockout on its own.
    overheated: ship.overheated || heat >= 1,
  }
}

// Cools engine heat each tick and clears the overheat lockout once heat falls
// back below the re-engage threshold (hysteresis — you can't tap in/out at the
// cap). Cooling rate is the ship's upgraded heatCoolRate.
export function tickEngineHeat(ship: Ship, dt: number): Ship {
  if (ship.engineHeat <= 0 && !ship.overheated) return ship
  const heat = Math.max(0, ship.engineHeat - ship.heatCoolRate * dt)
  const overheated = ship.overheated && heat > PATH.heatReengage
  return { ...ship, engineHeat: heat, overheated }
}

// Walks the ship along its move order. Turn-rate limited, so it arcs onto each
// waypoint rather than pivoting — a drawn corner reads as a ship flying it, and
// you can't juke instantly. Clears the order (and stops) on the last waypoint.
export function followPath(ship: Ship, dt: number, slowMult = 1): Ship {
  const order = ship.moveOrder
  if (order === null) return ship

  // Retire every waypoint that's done with — reached, or already flown past.
  //
  // "Flown past" matters as much as "reached": turn-rate limited steering has a
  // turn radius of speed/turnRate, and a waypoint sitting inside that radius
  // cannot be flown to at all. The ship sweeps by, swings back, and orbits it
  // forever. Retiring a passed point makes it cut the corner instead.
  //
  // Passed is measured against the PATH's own direction — has the ship crossed
  // the plane through the waypoint, perpendicular to the segment arriving at it.
  // Measuring against the ship's facing instead is wrong at the start of a
  // course, where it hasn't turned toward the path yet: a course drawn back past
  // the ship's nose would read as entirely behind and be discarded whole.
  let index = order.index
  while (index < order.points.length) {
    const { x, y } = toroidalDelta(ship.pos, order.points[index])
    if (x * x + y * y <= PATH.arriveRadius * PATH.arriveRadius) {
      index += 1
      continue
    }
    // The first point is anchored under the ship at release, so it has no
    // incoming segment to measure against — the reach test above retires it.
    if (index === 0) break
    const prev = order.points[index - 1]
    const segX = order.points[index].x - prev.x
    const segY = order.points[index].y - prev.y
    const segLen = Math.hypot(segX, segY)
    // dot(ship − waypoint, segment) > 0 ⇒ the ship is beyond the waypoint.
    if (segLen <= 0.0001 || -(x * segX + y * segY) / segLen <= 0) break
    index += 1
  }
  if (index >= order.points.length) {
    return { ...ship, moveOrder: null, vel: { x: 0, y: 0 } }
  }

  const speed = ship.pathSpeed * (ship.overheated ? PATH.overheatSpeedMult : 1) * slowMult
  const heading = steerToward(ship.pos, ship.lastHeading, order.points[index], PATH.turnRate, dt)
  const velX = heading.x * speed
  const velY = heading.y * speed
  return {
    ...ship,
    // No walls on the torus — the world-wrap pass carries the ship around.
    pos: { x: ship.pos.x + velX * dt, y: ship.pos.y + velY * dt },
    vel: { x: velX, y: velY },
    lastHeading: heading,
    moveOrder: index === order.index ? order : { points: order.points, index },
  }
}

// Holds position with a small cosmetic sway, so a ship with nothing to do reads
// as idling rather than as a frozen sprite. Perpendicular to its facing and
// zero-mean, so it never carries the ship anywhere and can never be mistaken
// for the ship deciding to go somewhere.
export function tickIdle(ship: Ship, dt: number): Ship {
  const swayPhase = ship.swayPhase + dt * IDLE_SWAY.frequency
  const sway = IDLE_SWAY.amplitude * Math.cos(swayPhase * Math.PI * 2)
  const velX = -ship.lastHeading.y * sway
  const velY = ship.lastHeading.x * sway
  return {
    ...ship,
    pos: { x: ship.pos.x + velX * dt, y: ship.pos.y + velY * dt },
    vel: { x: velX, y: velY },
    swayPhase,
  }
}

// The ship's only autonomy: a short kick away from a closing threat — and only
// while it has NO move order. It never countermands a path the player drew; if
// you steered it into danger, it holds the line you gave it.
export function tickDodge(ship: Ship, dt: number, threat: { pos: Vec2; vel: Vec2 } | null): Ship {
  const dodgeCooldown = Math.max(0, ship.dodgeCooldown - dt)
  const ticked = dodgeCooldown === ship.dodgeCooldown ? ship : { ...ship, dodgeCooldown }
  if (ship.moveOrder !== null || dodgeCooldown > 0 || threat === null) return ticked

  const { x: dx, y: dy } = toroidalDelta(ship.pos, threat.pos)
  const dist = Math.hypot(dx, dy)
  if (dist > ship.dodgeRadius || dist < 0.0001) return ticked
  // Only react to something actually coming at us — a threat drifting away is
  // no reason to move, and reacting to it would look like a twitch.
  const closingSpeed = -(dx * threat.vel.x + dy * threat.vel.y) / dist
  if (closingSpeed <= 0) return ticked

  return {
    ...ticked,
    burstVel: { x: (-dx / dist) * DODGE.burstSpeed, y: (-dy / dist) * DODGE.burstSpeed },
    dodgeCooldown: DODGE.cooldown,
  }
}

// Advances a dodge kick: moves the ship by its burst velocity and decays it.
// Returns `active: true` while the kick is meaningful; once it fades the
// velocity is zeroed and normal movement resumes.
export function tickBurst(ship: Ship, dt: number, slowMult = 1): { ship: Ship; active: boolean } {
  const speed = Math.hypot(ship.burstVel.x, ship.burstVel.y)
  if (speed < DODGE.minSpeed) {
    if (ship.burstVel.x === 0 && ship.burstVel.y === 0) return { ship, active: false }
    return { ship: { ...ship, burstVel: { x: 0, y: 0 } }, active: false }
  }

  // A slow nebula drags this frame's travel without sapping the stored
  // momentum, so the kick resumes full speed once the ship clears the zone.
  const decay = Math.exp(-DODGE.decay * dt)
  return {
    ship: {
      ...ship,
      pos: {
        x: ship.pos.x + ship.burstVel.x * dt * slowMult,
        y: ship.pos.y + ship.burstVel.y * dt * slowMult,
      },
      vel: { x: ship.burstVel.x * slowMult, y: ship.burstVel.y * slowMult },
      burstVel: { x: ship.burstVel.x * decay, y: ship.burstVel.y * decay },
      lastHeading: { x: ship.burstVel.x / speed, y: ship.burstVel.y / speed },
    },
    active: true,
  }
}

export function applyDamageToShip(ship: Ship, damage: number): Ship {
  if (damage <= 0) return ship
  // Escape Mode grants full damage immunity to both HP and shield.
  if (ship.escapeMode !== null) return ship
  // Post-hit i-frame: a blow through the shield bought a brief window where the
  // ship shrugs off everything, so a swarm can't chain hits into an instant kill.
  if (ship.damageIFrame > 0) return ship
  const shieldAbsorb = Math.min(ship.shield, damage)
  const hpDamage = damage - shieldAbsorb
  // Flash white only on HP damage (a shield absorb reads via its ring), throttled
  // so continuous damage — a wandering black hole core — pulses white now and then
  // instead of pinning the sprite solid white.
  const flashing = hpDamage > 0 && ship.hitFlashCooldown <= 0
  return {
    ...ship,
    shield: ship.shield - shieldAbsorb,
    // Any hit to the shield resets the regen timer — healing only begins after
    // 3 seconds with no damage taken.
    shieldCooldownRemaining: shieldAbsorb > 0 ? SHIELD_COOLDOWN : ship.shieldCooldownRemaining,
    hp: ship.hp - hpDamage,
    hitFlash: flashing ? ANIMATION.hitFlash : ship.hitFlash,
    hitFlashCooldown: flashing ? ANIMATION.hitFlashThrottle : ship.hitFlashCooldown,
    // A hit that reaches HP arms the i-frame; a pure shield absorb leaves the ship
    // fully exposed, so the shield stays a resource that drains under fire.
    damageIFrame: hpDamage > 0 ? DAMAGE_IFRAME : ship.damageIFrame,
  }
}

// Drives Escape Mode each tick. Returns the updated ship plus any flame trail
// particles spawned this frame. When escape is over the field is nulled out.
export function tickEscapeMode(
  ship: Ship,
  dt: number,
  trailAccumulator: number
): { ship: Ship; particles: Particle[]; trailAccumulator: number } {
  if (ship.escapeMode === null) {
    return { ship, particles: [], trailAccumulator: 0 }
  }

  const e = ship.escapeMode
  const timer = e.timer - dt
  const particles: Particle[] = []
  let nextAcc = trailAccumulator

  if (e.phase === EscapeModePhase.charge) {
    const speed = ship.speed * ESCAPE_MODE.chargeSpeedMultiplier
    const vel = { x: e.heading.x * speed, y: e.heading.y * speed }
    const pos = { x: ship.pos.x + vel.x * dt, y: ship.pos.y + vel.y * dt }
    if (timer <= 0) {
      return {
        ship: {
          ...ship,
          pos,
          vel,
          lastHeading: e.heading,
          escapeMode: {
            phase: EscapeModePhase.dash,
            timer: ESCAPE_MODE.dashDuration,
            heading: e.heading,
          },
        },
        particles,
        trailAccumulator: 0,
      }
    }
    return {
      ship: { ...ship, pos, vel, lastHeading: e.heading, escapeMode: { ...e, timer } },
      particles,
      trailAccumulator: nextAcc,
    }
  }

  // Dash phase — fast straight line + flame trail.
  const speed = ship.speed * ESCAPE_MODE.dashSpeedMultiplier
  const vel = { x: e.heading.x * speed, y: e.heading.y * speed }
  const pos = { x: ship.pos.x + vel.x * dt, y: ship.pos.y + vel.y * dt }

  nextAcc += dt
  while (nextAcc >= ESCAPE_MODE.trailInterval) {
    nextAcc -= ESCAPE_MODE.trailInterval
    particles.push(
      createParticle(
        pos,
        { x: -vel.x * 0.15, y: -vel.y * 0.15 },
        ESCAPE_MODE.trailColor,
        ESCAPE_MODE.trailLifetime,
        ESCAPE_MODE.trailSize
      )
    )
  }

  if (timer <= 0) {
    return {
      ship: { ...ship, pos, vel, lastHeading: e.heading, escapeMode: null },
      particles,
      trailAccumulator: 0,
    }
  }
  return {
    ship: { ...ship, pos, vel, lastHeading: e.heading, escapeMode: { ...e, timer } },
    particles,
    trailAccumulator: nextAcc,
  }
}
