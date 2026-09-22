import { describe, it, expect, beforeEach } from 'vitest'
import {
  applyDamageToShip,
  followPath,
  issueMoveOrder,
  tickBurst,
  tickDodge,
  tickIdle,
} from './ship'
import { createShip } from './entity-creator'
import { DAMAGE_IFRAME, DODGE, IDLE_SWAY, NEBULA, PATH, WORLD_SIZE } from '../../data'
import { ShipKind } from '../types'
import type { Ship, Vec2 } from '../types'
import { rng } from '../math/random'

beforeEach(() => rng.reseed(3))

describe('applyDamageToShip — post-hit invincibility', () => {
  // Zero shield so damage lands straight on HP, and arm nothing else.
  const bareShip = () => ({ ...createShip(ShipKind.fighter, WORLD_SIZE), shield: 0 })

  it('arms the i-frame on a hit that reaches HP', () => {
    const hit = applyDamageToShip(bareShip(), 10)
    expect(hit.hp).toBe(bareShip().hp - 10)
    expect(hit.damageIFrame).toBe(DAMAGE_IFRAME)
  })

  it('shrugs off further hits while the i-frame is active — a swarm can not chain a kill', () => {
    let ship = bareShip()
    const startHp = ship.hp
    ship = applyDamageToShip(ship, 10) // lands, arms i-frame
    // Nine more contacts in the same beat (no tick to decay the i-frame) do nothing.
    for (let i = 0; i < 9; i++) ship = applyDamageToShip(ship, 10)
    expect(ship.hp).toBe(startHp - 10)
  })

  it('does not arm the i-frame on a pure shield absorb — the shield still drains under fire', () => {
    const ship = { ...createShip(ShipKind.fighter, WORLD_SIZE), shield: 50 }
    const hit = applyDamageToShip(ship, 10)
    expect(hit.shield).toBe(40)
    expect(hit.hp).toBe(ship.hp)
    expect(hit.damageIFrame).toBe(0)
  })

  it('lands again once the i-frame has decayed to zero', () => {
    let ship = applyDamageToShip(bareShip(), 10)
    ship = { ...ship, damageIFrame: 0 } // simulate the frame tick draining it
    const startHp = ship.hp
    ship = applyDamageToShip(ship, 10)
    expect(ship.hp).toBe(startHp - 10)
  })
})

describe('slow nebula hinders the ship', () => {
  it('only gently weakens a dodge kick (the gentler multiplier)', () => {
    const kicked = { ...createShip(ShipKind.fighter, WORLD_SIZE), burstVel: { x: 400, y: 0 } }
    const full = tickBurst(kicked, 0.1, 1).ship
    const dragged = tickBurst(kicked, 0.1, NEBULA.slowSlingMult).ship
    expect(dragged.pos.x - kicked.pos.x).toBeCloseTo(
      (full.pos.x - kicked.pos.x) * NEBULA.slowSlingMult,
      4
    )
    // The kick is hindered far less than the general drag, so escape stays viable.
    expect(NEBULA.slowSlingMult).toBeGreaterThan(NEBULA.slowMult)
  })

  it('drags path following (covers less ground, but still moves)', () => {
    const start = { x: 1000, y: 1000 }
    const order = { points: [{ x: 1600, y: 1000 }], index: 0 }
    let full: Ship = {
      ...createShip(ShipKind.fighter, WORLD_SIZE),
      pos: { ...start },
      moveOrder: order,
    }
    let slow: Ship = {
      ...createShip(ShipKind.fighter, WORLD_SIZE),
      pos: { ...start },
      moveOrder: order,
    }
    for (let i = 0; i < 10; i++) {
      full = followPath(full, 0.1, 1)
      slow = followPath(slow, 0.1, NEBULA.slowMult)
    }
    const movedFull = Math.hypot(full.pos.x - start.x, full.pos.y - start.y)
    const movedSlow = Math.hypot(slow.pos.x - start.x, slow.pos.y - start.y)
    expect(movedSlow).toBeGreaterThan(0)
    expect(movedSlow).toBeLessThan(movedFull)
  })
})

describe('followPath', () => {
  const at = (pos: Vec2, points: Vec2[]): Ship => ({
    ...createShip(ShipKind.fighter, WORLD_SIZE),
    pos: { ...pos },
    lastHeading: { x: 1, y: 0 },
    moveOrder: { points, index: 0 },
  })

  it('walks the waypoints in order and clears the order at the end', () => {
    let ship: Ship = at({ x: 1000, y: 1000 }, [
      { x: 1200, y: 1000 },
      { x: 1200, y: 1200 },
    ])
    // Generous budget: the turn-rate cap means the corner is arced, not cut.
    for (let i = 0; i < 900 && ship.moveOrder !== null; i++) ship = followPath(ship, 0.05)
    expect(ship.moveOrder).toBeNull()
    expect(ship.vel).toEqual({ x: 0, y: 0 })
    expect(Math.hypot(ship.pos.x - 1200, ship.pos.y - 1200)).toBeLessThanOrEqual(PATH.arriveRadius)
  })

  // Regression: retiring waypoints by whether they sat behind the ship's FACING
  // discarded any course drawn against it. A fresh ship faces +y, so dragging up
  // the screen marked every waypoint as already-behind and the order was thrown
  // away on the first tick — the ship simply refused to move.
  it('flies a course drawn straight against its current facing', () => {
    const fresh = createShip(ShipKind.fighter, WORLD_SIZE)
    const ship: Ship = {
      ...fresh,
      pos: { x: 1000, y: 1000 },
      // What createShip actually starts with, which is the whole point here.
      lastHeading: { x: 0, y: 1 },
      moveOrder: {
        points: [
          { x: 1000, y: 1000 },
          { x: 1000, y: 900 },
          { x: 1000, y: 800 },
        ],
        index: 0,
      },
    }
    expect(fresh.lastHeading).toEqual({ x: 0, y: 1 })
    let flown = ship
    for (let i = 0; i < 900 && flown.moveOrder !== null; i++) flown = followPath(flown, 1 / 60)
    // It went up the screen (−y) rather than standing still or bailing out.
    expect(flown.pos.y).toBeLessThan(950)
    expect(flown.moveOrder).toBeNull()
  })

  it('keeps a course aimed at an enemy instead of stalling short of it', () => {
    // Nothing about a destination should cancel an order — the player's course
    // outranks anything sitting on it.
    const ship = at({ x: 1000, y: 1000 }, [
      { x: 1000, y: 1000 },
      { x: 1000, y: 880 },
      { x: 1000, y: 760 },
    ])
    let flown = ship
    for (let i = 0; i < 900 && flown.moveOrder !== null; i++) flown = followPath(flown, 1 / 60)
    expect(Math.hypot(flown.pos.x - 1000, flown.pos.y - 760)).toBeLessThan(PATH.arriveRadius * 4)
  })

  // Regression: turn-rate limited steering has a turn radius of speed/turnRate.
  // Any waypoint inside that radius can't be flown to — the ship swept past it,
  // swung back, and orbited forever, both mid-path and on the last point.
  // followPath now retires a waypoint once the ship crosses its plane.
  it('never orbits a waypoint it cannot turn tightly enough to reach', () => {
    // Worst case: the next waypoint sits just off the nose, well inside the turn
    // radius, so a pure steer-and-fly loop can only circle it.
    let ship = at({ x: 1000, y: 1000 }, [
      { x: 1004, y: 1000 + PATH.arriveRadius * 2 },
      { x: 1600, y: 1000 },
    ])
    for (let i = 0; i < 900 && ship.moveOrder !== null; i++) ship = followPath(ship, 1 / 60)
    expect(ship.moveOrder).toBeNull()
  })

  it('never orbits on the fastest variant, whose turn radius exceeds the arrival radius', () => {
    // The interceptor is the real risk: pathSpeed / turnRate lands outside
    // arriveRadius, so geometry alone cannot close on a tight waypoint.
    const interceptor: Ship = {
      ...createShip(ShipKind.interceptor, WORLD_SIZE),
      pos: { x: 1000, y: 1000 },
      lastHeading: { x: 1, y: 0 },
      moveOrder: { points: [{ x: 1006, y: 1024 }], index: 0 },
    }
    expect(interceptor.pathSpeed / PATH.turnRate).toBeGreaterThan(PATH.arriveRadius)
    let ship = interceptor
    for (let i = 0; i < 900 && ship.moveOrder !== null; i++) ship = followPath(ship, 1 / 60)
    expect(ship.moveOrder).toBeNull()
  })

  it('finishes a course whose points are packed tighter than its turn radius', () => {
    // resampleSpacing is smaller than the turn radius of the faster variants, so
    // a real drawn path is exactly this shape.
    const points = Array.from({ length: 20 }, (_, i) => ({
      x: 1000 + (i + 1) * PATH.resampleSpacing,
      y: 1000,
    }))
    let ship = at({ x: 1000, y: 1000 }, points)
    for (let i = 0; i < 2000 && ship.moveOrder !== null; i++) ship = followPath(ship, 1 / 60)
    expect(ship.moveOrder).toBeNull()
  })

  it('stops near the last waypoint instead of circling back for it', () => {
    // Overshooting the final point and settling beats orbiting it: the player
    // asked to go there, not to loop around it.
    let ship = at({ x: 1000, y: 1000 }, [{ x: 1002, y: 1030 }])
    for (let i = 0; i < 900 && ship.moveOrder !== null; i++) ship = followPath(ship, 1 / 60)
    expect(ship.moveOrder).toBeNull()
    expect(Math.hypot(ship.pos.x - 1002, ship.pos.y - 1030)).toBeLessThan(PATH.arriveRadius * 4)
  })

  it('skips waypoints already inside the arrival radius in a single tick', () => {
    // The first point sits under the ship by design (the stroke starts there),
    // so it must not cost a tick — and neither must a tight scribble's cluster.
    const ship = at({ x: 1000, y: 1000 }, [
      { x: 1000, y: 1000 },
      { x: 1000 + PATH.arriveRadius / 2, y: 1000 },
      { x: 1600, y: 1000 },
    ])
    expect(followPath(ship, 0.016).moveOrder?.index).toBe(2)
  })

  it('takes the short way across the world seam instead of the long way round', () => {
    // Ship just inside the right edge, waypoint just inside the left edge.
    const ship = at({ x: WORLD_SIZE.x - 40, y: 1000 }, [{ x: 40, y: 1000 }])
    const moved = followPath(ship, 0.05)
    expect(moved.pos.x).toBeGreaterThan(ship.pos.x) // heading +x, through the seam
  })

  it('crawls while overheated', () => {
    const points = [{ x: 1600, y: 1000 }]
    const cool = followPath(at({ x: 1000, y: 1000 }, points), 0.1)
    const hot = followPath({ ...at({ x: 1000, y: 1000 }, points), overheated: true }, 0.1)
    expect(hot.pos.x - 1000).toBeCloseTo((cool.pos.x - 1000) * PATH.overheatSpeedMult, 4)
  })
})

describe('issueMoveOrder', () => {
  const base = () => createShip(ShipKind.fighter, WORLD_SIZE)

  it('charges heat by path length, so short spam costs the same per unit as one long sweep', () => {
    const short = issueMoveOrder(base(), [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ])
    const long = issueMoveOrder(base(), [
      { x: 0, y: 0 },
      { x: 400, y: 0 },
    ])
    expect(short.engineHeat).toBeCloseTo(100 * base().heatPerUnit, 8)
    expect(long.engineHeat).toBeCloseTo(4 * short.engineHeat, 8)
  })

  it('is a no-op while the drive is on cooldown', () => {
    const ship = { ...base(), orderCooldownRemaining: 0.2 }
    const result = issueMoveOrder(ship, [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ])
    expect(result).toBe(ship)
  })

  it('charges double heat while overheated, but still accepts the order', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ]
    const hot = issueMoveOrder({ ...base(), engineHeat: 0.6, overheated: true }, path)
    expect(hot.moveOrder).not.toBeNull()
    expect(hot.engineHeat).toBeCloseTo(0.6 + 2 * 100 * base().heatPerUnit, 8)
  })

  it('cancels a dodge kick still in flight — the player overrides the reflex', () => {
    const kicked = { ...base(), burstVel: { x: 300, y: 0 } }
    const ordered = issueMoveOrder(kicked, [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ])
    expect(ordered.burstVel).toEqual({ x: 0, y: 0 })
  })
})

describe('tickDodge — the ship never countermands an order', () => {
  const closingThreat = {
    pos: { x: 1000 + DODGE.baseTriggerRadius / 2, y: 1000 },
    vel: { x: -200, y: 0 },
  }
  const idle = () => ({ ...createShip(ShipKind.fighter, WORLD_SIZE), pos: { x: 1000, y: 1000 } })

  it('kicks away from a closing threat while holding position', () => {
    const ship = tickDodge(idle(), 0.016, closingThreat)
    expect(ship.burstVel.x).toBeLessThan(0) // away from the threat (which sits at +x)
    expect(Math.hypot(ship.burstVel.x, ship.burstVel.y)).toBeCloseTo(DODGE.burstSpeed, 4)
    expect(ship.dodgeCooldown).toBe(DODGE.cooldown)
  })

  it('stays put for the same threat while a move order is live', () => {
    const onCourse = { ...idle(), moveOrder: { points: [{ x: 2000, y: 1000 }], index: 0 } }
    const ship = tickDodge(onCourse, 0.016, closingThreat)
    expect(ship.burstVel).toEqual({ x: 0, y: 0 })
    expect(ship.dodgeCooldown).toBe(0)
  })

  it('ignores a threat that is drifting away rather than closing', () => {
    const leaving = { ...closingThreat, vel: { x: 200, y: 0 } }
    expect(tickDodge(idle(), 0.016, leaving).burstVel).toEqual({ x: 0, y: 0 })
  })

  it('ignores a threat beyond the dodge radius', () => {
    const distant = {
      pos: { x: 1000 + DODGE.baseTriggerRadius * 2, y: 1000 },
      vel: { x: -200, y: 0 },
    }
    expect(tickDodge(idle(), 0.016, distant).burstVel).toEqual({ x: 0, y: 0 })
  })

  it('will not re-fire until the cooldown drains', () => {
    const onCd = { ...idle(), dodgeCooldown: 1 }
    const ship = tickDodge(onCd, 0.1, closingThreat)
    expect(ship.burstVel).toEqual({ x: 0, y: 0 })
    expect(ship.dodgeCooldown).toBeCloseTo(0.9, 6)
  })
})

describe('tickIdle', () => {
  it('sways without going anywhere — a held ship holds its ground', () => {
    const start = { x: 1000, y: 1000 }
    let ship = { ...createShip(ShipKind.fighter, WORLD_SIZE), pos: { ...start }, swayPhase: 0 }
    // A full sway cycle: the perpendicular wobble is zero-mean, so it returns.
    const steps = 600
    const dt = 1 / IDLE_SWAY.frequency / steps
    for (let i = 0; i < steps; i++) ship = tickIdle(ship, dt)
    expect(Math.hypot(ship.pos.x - start.x, ship.pos.y - start.y)).toBeLessThan(IDLE_SWAY.amplitude)
  })

  it('leaves the ship facing where it was — a sway is not a heading', () => {
    const ship = { ...createShip(ShipKind.fighter, WORLD_SIZE), lastHeading: { x: 0, y: -1 } }
    expect(tickIdle(ship, 0.1).lastHeading).toEqual({ x: 0, y: -1 })
  })
})
