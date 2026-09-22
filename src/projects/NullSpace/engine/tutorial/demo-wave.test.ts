import { describe, it, expect } from 'vitest'
import { createInitialState } from '../game-loop'
import { CollectibleKind, GamePhase, ShipKind } from '../types'
import { updateEnemyMovement } from '../entities/enemy'
import {
  applyTutorialStepEnter,
  ensureTutorialEnemy,
  pickSpotlightEnemyId,
  startTutorialRun,
} from './demo-wave'
import { TUTORIAL_STEPS } from './tutorial-script'
import { METEORITE_STRIKE } from '../abilities/ability-data'
import { toroidalDelta } from '../math/toroid'
import { HAZARD } from '../../data'

describe('startTutorialRun', () => {
  const run = () => startTutorialRun(createInitialState())

  it('starts a playing fighter run', () => {
    const state = run()
    expect(state.phase).toBe(GamePhase.playing)
    expect(state.shipKind).toBe(ShipKind.fighter)
  })

  it('places harmless, stationary demo drones ahead', () => {
    const state = run()
    expect(state.enemies.length).toBeGreaterThan(0)
    for (const e of state.enemies) {
      expect(e.damage).toBe(0)
      expect(e.speed).toBe(0)
    }
  })

  it('keeps the wave economy off so wave-complete can never fire', () => {
    const state = run()
    expect(state.spawn.total).toBe(0)
    expect(state.spawn.queue).toEqual([])
  })

  it('lowers the power pool so a few casts drain it', () => {
    const state = run()
    expect(state.maxPower).toBeLessThan(createInitialState().maxPower)
    expect(state.power).toBe(state.maxPower)
  })

  it('slows power regen below the meteorite cost so the drain beat can complete', () => {
    const state = run()
    expect(state.powerRegen).toBeLessThan(createInitialState().powerRegen)
    expect(state.powerRegen).toBeLessThan(METEORITE_STRIKE.powerCost)
  })

  it('flags the run as a tutorial so the calamity scheduler stays off', () => {
    expect(run().isTutorial).toBe(true)
  })

  it('unlocks a second ability so the swap beat has a target', () => {
    const state = run()
    expect(state.abilities.filter((a) => a.unlocked).length).toBeGreaterThanOrEqual(2)
  })

  // Regression: demo drones were chase + speed 0, so a knockback bump was
  // never damped (chase smooths velocity at a rate of speed/30 = 0) and the drone
  // coasted forever. Stationary movement decays the bump back to rest.
  it('damps a knockback bump instead of coasting forever', () => {
    const state = run()
    let drone = { ...state.enemies[0], vel: { x: 240, y: 0 } }
    for (let i = 0; i < 180; i++) {
      drone = updateEnemyMovement([drone], state.ship, [], [], 1 / 60)[0]
    }
    expect(Math.hypot(drone.vel.x, drone.vel.y)).toBeLessThan(1)
  })
})

describe('ensureTutorialEnemy', () => {
  it('spawns a fresh, harmless drone when none remain', () => {
    const empty = { ...startTutorialRun(createInitialState()), enemies: [] }
    const refilled = ensureTutorialEnemy(empty)
    expect(refilled.enemies.length).toBe(1)
    expect(refilled.enemies[0].damage).toBe(0)
  })

  it('leaves the state untouched while an enemy still lives', () => {
    const state = startTutorialRun(createInitialState())
    expect(ensureTutorialEnemy(state)).toBe(state)
  })
})

describe('applyTutorialStepEnter', () => {
  const base = () => startTutorialRun(createInitialState())
  const stepWhere = (pred: (s: (typeof TUTORIAL_STEPS)[number]) => boolean) =>
    TUTORIAL_STEPS.find(pred)!

  it('drops a space metal pickup on the collect beat', () => {
    const after = applyTutorialStepEnter(
      base(),
      stepWhere((s) => !!s.spawnsMetal)
    )
    expect(after.collectibles.some((c) => c.kind === CollectibleKind.spaceMetal)).toBe(true)
  })

  it('parks shield regen on the collect beat so the mine damage sticks until repaired', () => {
    const after = applyTutorialStepEnter(
      base(),
      stepWhere((s) => !!s.parksShieldRegen)
    )
    expect(after.ship.shieldCooldownRemaining).toBeGreaterThan(100)
  })

  // The ship holds position now, so a mine laid ahead of it would sit there
  // untouched and the shipDamaged beat would never resolve. It has to be within
  // contact range of the hull.
  it('sets the mine against the hull and clears enemies so it goes off at once', () => {
    const before = base()
    const after = applyTutorialStepEnter(
      before,
      stepWhere((s) => !!s.spawnsMine)
    )
    expect(after.hazards).toHaveLength(1)
    expect(after.enemies).toHaveLength(0)
    const { x, y } = toroidalDelta(before.ship.pos, after.hazards[0].pos)
    expect(Math.hypot(x, y)).toBeLessThanOrEqual(before.ship.radius + HAZARD.mineRadius)
  })

  // Guards the staged handoff into the mine beat: the drones burst into death
  // anims (not a silent vanish), and sparks flag both the bursts and the mine.
  it('stages the mine handoff: drone bursts and spawn sparks', () => {
    const before = base()
    const after = applyTutorialStepEnter(
      before,
      stepWhere((s) => !!s.spawnsMine)
    )
    expect(after.deathAnims.length).toBe(before.deathAnims.length + before.enemies.length)
    expect(after.particles.length).toBeGreaterThan(before.particles.length)
  })

  it('clears leftover mines when the collect beat opens', () => {
    const mined = applyTutorialStepEnter(
      base(),
      stepWhere((s) => !!s.spawnsMine)
    )
    expect(mined.hazards.length).toBeGreaterThan(0)
    const collected = applyTutorialStepEnter(
      mined,
      stepWhere((s) => !!s.spawnsMetal)
    )
    expect(collected.hazards).toHaveLength(0)
  })
})

describe('pickSpotlightEnemyId', () => {
  it('returns the nearest living enemy id', () => {
    const state = startTutorialRun(createInitialState())
    const id = pickSpotlightEnemyId(state)
    expect(state.enemies.some((e) => e.id === id)).toBe(true)
  })

  it('returns null when no enemies remain', () => {
    const state = { ...startTutorialRun(createInitialState()), enemies: [] }
    expect(pickSpotlightEnemyId(state)).toBeNull()
  })
})
