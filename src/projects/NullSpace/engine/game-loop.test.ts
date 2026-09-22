import { describe, it, expect, beforeEach } from 'vitest'
import {
  createInitialState,
  moveToShipSelection,
  rollLevelUpWeaponOffers,
  startGame,
  startNextWave,
  updateGameState,
  applyUpgradeToState,
  devUnlockWeapon,
  devGrantUltimate,
  finishUpgradeScreen,
  beginWarp,
  completeWarp,
  advanceWarp,
  advanceDeathSequence,
} from './game-loop'
import {
  createAlly,
  createDeathAnim,
  createEnemy,
  createParticle,
  createProjectile,
} from './entities/entity-creator'
import { createAbilities } from './abilities'
import { tickEscapeMode } from './entities/ship'
import {
  AbilityKind,
  CollectibleKind,
  EffectKind,
  EnemyKind,
  EscapeModePhase,
  GamePhase,
  HazardKind,
  NebulaVariant,
  ProjectileOwner,
  ShipKind,
  HelperWeaponKind,
} from './types'
import { UpgradeId } from './upgrade-ids'
import { BOSS_KINDS } from './bosses'
import { updateBossAI } from './bosses/boss-ai'
import { getBossRuntime } from './bosses/boss-definition'
import { WormStage } from './bosses/void-worm'
import { createNebula } from './calamities/nebula'
import { createWormhole } from './calamities/wormhole'
import { startTutorialRun } from './tutorial/demo-wave'
import { isBossWave, sectorProgress } from './world/waves'
import { toroidalDistance } from './math/toroid'
import {
  ANIMATION,
  BOSS_LEVEL_INTERVAL,
  DODGE,
  ENEMY_STATS,
  HAZARD,
  IDLE_SWAY,
  NEBULA,
  PATH,
  POWER_DEFAULTS,
  WARP,
  WAVES_PER_LEVEL,
  WORLD_SIZE,
  WORMHOLE,
} from '../data'
import type { Vec2 } from './types'
import { TELEKINESIS, SOLAR_FLARE } from './abilities/ability-data'
import { rng, setSessionSeed } from './math/random'

// startGame/createInitialState reseed the rng from the wall clock in production
// (a unique sequence per run). Pin a fixed seed so those reseeds are reproducible
// and rng-dependent assertions can't flake across runs.
const TEST_SEED = 12345

beforeEach(() => {
  localStorage.clear()
  setSessionSeed(TEST_SEED)
  rng.reseed(TEST_SEED)
})

describe('createInitialState', () => {
  it('starts in menu phase', () => {
    const state = createInitialState()
    expect(state.phase).toBe(GamePhase.menu)
    expect(state.wave).toBe(0)
    expect(state.score).toBe(0)
    expect(state.currency).toBe(0)
    expect(state.level).toBe(0)
  })
})

describe('startGame', () => {
  it('transitions to playing phase', () => {
    const initial = createInitialState()
    const started = startGame(initial, ShipKind.fighter)
    expect(started.phase).toBe(GamePhase.playing)
    expect(started.currency).toBe(0)
  })

  it('creates a ship with full health', () => {
    const state = startGame(createInitialState(), ShipKind.fighter)
    const waved = startNextWave(state)
    expect(waved.ship.hp).toBe(waved.ship.maxHp)
  })
})

describe('moveToShipSelection', () => {
  // Regression: a defeated run's enemies used to linger on the ship-select
  // background because only the phase changed.
  it('clears the previous run entities so the background is empty', () => {
    const dirty = {
      ...createInitialState(),
      enemies: [createEnemy(EnemyKind.drone, { x: 0, y: 0 })],
      particles: [createEnemy(EnemyKind.drone, { x: 0, y: 0 })].map(() => ({
        id: 'p',
        pos: { x: 0, y: 0 },
        vel: { x: 0, y: 0 },
        lifetime: 1,
        elapsed: 0,
        color: '#fff',
        size: 2,
      })),
    }
    const next = moveToShipSelection(dirty)
    expect(next.phase).toBe(GamePhase.shipSelection)
    expect(next.enemies).toEqual([])
    expect(next.particles).toEqual([])
  })
})

describe('calamities — kills count but pay nothing', () => {
  // Locked rule: a mine/shockwave kill tallies and animates, but drops no score,
  // currency, or loot — so hazards can't be farmed (mirrors ship-collision kills).
  it('a mine kill increments kills without granting score, currency, or loot', () => {
    const base = startGame(createInitialState(), ShipKind.fighter)
    // A lone, near-dead enemy parked on a mine, far from the ship so only the mine
    // can reach it. calamityTimer is parked high so no shockwave erupts this step.
    const minePos = { x: base.ship.pos.x + 600, y: base.ship.pos.y }
    const enemy = { ...createEnemy(EnemyKind.drone, { ...minePos }), hp: 1 }
    const mine = {
      id: 'm',
      kind: HazardKind.mine,
      pos: { ...minePos },
      radius: HAZARD.mineRadius,
      damage: HAZARD.mineDamage,
    }
    const state = { ...base, enemies: [enemy], hazards: [mine], calamityTimer: 999 }
    const next = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })

    expect(next.enemies).toHaveLength(0) // the blast killed it
    expect(next.hazards).toHaveLength(0) // single-use mine consumed
    expect(next.kills).toBe(base.kills + 1) // the kill still counts
    expect(next.score).toBe(state.score) // ...but no score
    expect(next.currency).toBe(state.currency) // ...no currency
    expect(next.collectibles).toHaveLength(0) // ...no loot
  })
})

describe('wave stall-escalation timing', () => {
  // The grace clock must not run while enemies are still spawning in — it starts
  // only once the last enemy has reached the field (the spawn queue is drained).
  const input = { clicks: [], selectedAbility: null }

  it('freezes the clock while spawning, then runs it once every enemy is in', () => {
    const base = startNextWave(startGame(createInitialState(), ShipKind.fighter)) // queues wave 1

    // Still spawning: queue non-empty + spawn delay not elapsed → clock pinned at 0.
    const spawning = { ...base, spawn: { ...base.spawn, waveTimer: 5, elapsed: 0 } }
    expect(updateGameState(spawning, 0.1, input).spawn.elapsed).toBe(0)

    // Last enemy spawned (queue empty), one still alive so the wave isn't over → clock runs.
    const enemy = {
      ...createEnemy(EnemyKind.drone, { x: base.ship.pos.x + 800, y: base.ship.pos.y }),
      hp: 1000,
    }
    const spawned = {
      ...base,
      enemies: [enemy],
      spawn: {
        ...base.spawn,
        queue: [],
        spawned: base.spawn.total,
        waveTimer: 0,
        timer: 0,
        elapsed: 5,
      },
    }
    expect(updateGameState(spawned, 0.1, input).spawn.elapsed).toBeGreaterThan(5)
  })
})

describe('startNextWave', () => {
  it('increments wave and queues enemies for spawning', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    expect(state.wave).toBe(1)
    expect(state.spawn.queue.length).toBeGreaterThan(0)
    expect(state.spawn.total).toBe(state.spawn.queue.length)
    expect(state.spawn.spawned).toBe(0)
    expect(state.level).toBe(1)
  })
})

describe('startNextWave — boss selection', () => {
  it('boss wave queues the pre-rolled nextBoss last and advances the selection', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    const expected = state.bossSelection.nextBoss
    state = startNextWave({ ...state, wave: 8 })

    expect(state.wave).toBe(9)
    expect(state.spawn.queue[state.spawn.queue.length - 1]).toBe(expected)
    expect(BOSS_KINDS).toContain(state.bossSelection.nextBoss)
  })

  it('non-boss waves leave the selection untouched', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    const before = state.bossSelection
    state = startNextWave(state)
    expect(state.bossSelection).toBe(before)
  })

  it('the first boss waves of a run spawn every boss once before any repeat', () => {
    const state = startGame(createInitialState(), ShipKind.fighter)
    const consumed: EnemyKind[] = []
    let current = state
    for (let i = 0; i < BOSS_KINDS.length; i++) {
      const bossWave = (i + 1) * 9
      current = startNextWave({ ...current, wave: bossWave - 1 })
      consumed.push(current.spawn.queue[current.spawn.queue.length - 1])
    }
    expect(consumed.slice().sort()).toEqual([...BOSS_KINDS].sort())
  })
})

describe('updateGameState', () => {
  it('does nothing when not playing', () => {
    const state = createInitialState()
    const updated = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    expect(updated.phase).toBe(GamePhase.menu)
  })

  it('regenerates ship HP when hpRegen > 0, capped at maxHp', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, ship: { ...state.ship, hp: 50, maxHp: 100, hpRegen: 10 } }
    const healed = updateGameState(state, 0.1, { clicks: [], selectedAbility: null })
    expect(healed.ship.hp).toBeGreaterThan(50)
    expect(healed.ship.hp).toBeLessThanOrEqual(100)

    const full = { ...state, ship: { ...state.ship, hp: 100, maxHp: 100, hpRegen: 10 } }
    const stillFull = updateGameState(full, 0.1, { clicks: [], selectedAbility: null })
    expect(stillFull.ship.hp).toBe(100)
  })

  it('does not regenerate HP when hpRegen is 0 (default)', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, ship: { ...state.ship, hp: 50, maxHp: 100, hpRegen: 0 } }
    const next = updateGameState(state, 0.1, { clicks: [], selectedAbility: null })
    expect(next.ship.hp).toBe(50)
  })

  it('moves enemies toward ship over time', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // Tick once to spawn an enemy from the queue
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    expect(state.enemies.length).toBeGreaterThan(0)

    // Place the enemy far down the forward axis so drift doesn't dominate.
    state = {
      ...state,
      enemies: state.enemies.map((e) => ({
        ...e,
        pos: { x: state.ship.pos.x, y: state.ship.pos.y + 800 },
      })),
    }

    const enemyBefore = state.enemies[0]
    const distBefore = Math.sqrt(
      (enemyBefore.pos.x - state.ship.pos.x) ** 2 + (enemyBefore.pos.y - state.ship.pos.y) ** 2
    )

    const updated = updateGameState(state, 0.5, { clicks: [], selectedAbility: null })
    const enemyAfter = updated.enemies.find((e) => e.id === enemyBefore.id)
    if (enemyAfter) {
      const distAfter = Math.sqrt(
        (enemyAfter.pos.x - updated.ship.pos.x) ** 2 + (enemyAfter.pos.y - updated.ship.pos.y) ** 2
      )
      expect(distAfter).toBeLessThan(distBefore)
    }
  })

  // Helper: drive a run to the frame the ship dies, returning the `dying` state.
  function reachShipDeath(score = 0, highScore = 0) {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // Tick to spawn enemies from queue
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    state = {
      ...state,
      score,
      highScore,
      ship: { ...state.ship, hp: 1, shield: 0 },
      enemies: state.enemies.map((e) => ({ ...e, pos: { ...state.ship.pos } })),
    }
    return updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
  }

  it('enters the dying sequence (not gameOver) when ship hp reaches 0', () => {
    const dying = reachShipDeath()
    expect(dying.phase).toBe(GamePhase.dying)
    expect(dying.deathTimer).toBeGreaterThan(0)
  })

  it('reduced motion spawns a calmer (smaller) death burst', () => {
    // Same lethal frame, only reducedMotion differs — the calm wreck must emit
    // strictly fewer particles than the full one (guards the reduced-motion gate
    // on the death burst + low-HP smoke).
    const lethal = (reducedMotion: boolean) => {
      let state = startGame(createInitialState(), ShipKind.fighter)
      state = startNextWave(state)
      state = {
        ...state,
        enemies: [],
        spawn: { ...state.spawn, queue: [] },
        ship: { ...state.ship, hp: 0, shield: 0 },
      }
      return updateGameState(state, 0.016, { clicks: [], selectedAbility: null, reducedMotion })
    }
    const calm = lethal(true)
    expect(calm.phase).toBe(GamePhase.dying)
    // Full wreck = 56 particles, calm = 10; the ~46 gap dwarfs the ±1 from the
    // rng-gated low-HP smoke, so the margin isolates the death-burst gate.
    expect(lethal(false).particles.length - calm.particles.length).toBeGreaterThan(40)
  })

  it('the dying sequence counts down, then flips to gameOver', () => {
    const dying = reachShipDeath()
    // Mid-sequence: still dying.
    const mid = advanceDeathSequence(dying, 0.1)
    expect(mid.phase).toBe(GamePhase.dying)
    expect(mid.deathTimer).toBeLessThan(dying.deathTimer)
    // Run past the full sequence duration: now gameOver.
    let s = dying
    for (let t = 0; t < ANIMATION.deathSequence + 0.1; t += 0.05) {
      s = advanceDeathSequence(s, 0.05)
    }
    expect(s.phase).toBe(GamePhase.gameOver)
  })

  it('flags a new high score only at the gameOver transition, never at the lethal hit', () => {
    // The killing frame must NOT yet flag a high score — that waits for gameOver.
    const dying = reachShipDeath(100, 50)
    expect(dying.isNewHighScore).toBe(false)

    const finishSequence = (start: ReturnType<typeof reachShipDeath>) => {
      let s = start
      for (let t = 0; t < ANIMATION.deathSequence + 0.1; t += 0.05) {
        s = advanceDeathSequence(s, 0.05)
      }
      return s
    }

    const beaten = finishSequence(dying)
    expect(beaten.phase).toBe(GamePhase.gameOver)
    expect(beaten.isNewHighScore).toBe(true)

    const tied = finishSequence(reachShipDeath(50, 50))
    expect(tied.isNewHighScore).toBe(false)
  })

  it('coasts under control, then warps, then shows the upgrade screen on sector clear', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = { ...state, wave: WAVES_PER_LEVEL, phase: GamePhase.playing }
    state = {
      ...state,
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 1, spawned: 1, waveTimer: 0 },
    }
    // The frame the last enemy dies: still flying under control, not yet warping.
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    expect(state.phase).toBe(GamePhase.playing)
    expect(state.warpDelay).toBeGreaterThan(0)
    // Fly out the brief pre-warp coast → the warp begins.
    for (let i = 0; i < 200 && state.phase === GamePhase.playing; i++) {
      state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    }
    expect(state.phase).toBe(GamePhase.warping) // warp after the coast
    expect(completeWarp(state).phase).toBe(GamePhase.upgradeScreen) // then the shop
  })

  it('opens the shop with no warp on the wave before a boss, squad intact', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    // The wave right before the first boss wave (boss every WAVES_PER_LEVEL × interval).
    const preBossWave = WAVES_PER_LEVEL * BOSS_LEVEL_INTERVAL - 1
    state = {
      ...state,
      wave: preBossWave,
      phase: GamePhase.playing,
      enemies: [],
      allies: [createAlly({ x: 0, y: 0 })],
      spawn: { ...state.spawn, queue: [], total: 1, spawned: 1, waveTimer: 0 },
    }
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    // Straight to the shop — no warp cutscene — with the boss wave now queued up.
    expect(state.phase).toBe(GamePhase.upgradeScreen)
    expect(isBossWave(state.wave)).toBe(true)
    // The boss is this sector's finale, so the squad rides into the fight (a warp
    // would have wiped it).
    expect(state.allies).toHaveLength(1)
  })

  it('flows straight into the next wave when a mid-sector wave clears', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const clearedWave = state.wave
    state = {
      ...state,
      enemies: [],
      spawn: { ...state.spawn, queue: [], spawned: state.spawn.total, waveTimer: 0 },
    }
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    // A mid-sector clear never freezes: play continues and the wave counter climbs.
    expect(state.phase).toBe(GamePhase.playing)
    expect(state.wave).toBe(clearedWave + 1)
  })
})

// The progression fix lives here: on sector clear the portal spawns just ahead
// of the ship (not at a fixed far point), a residual order/kick/escape is cancelled so
// the cutscene flight is clean, and dropped loot is set homing for the fly-in
// vacuum. A regression that mis-places the portal or skips the cleanup passes
// every advanceWarp test, so beginWarp needs its own guard.
describe('beginWarp', () => {
  it('spawns the portal ahead of the ship and primes the cutscene', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // Mid-order, mid-kick, mid-escape, with an unclaimed metal drop on the field.
    state = {
      ...state,
      spaceMetal: 2,
      collectibles: [
        {
          id: 'drop-1',
          kind: CollectibleKind.spaceMetal,
          pos: { x: state.ship.pos.x + 500, y: state.ship.pos.y },
          vel: { x: 0, y: 0 },
          value: 3,
          elapsed: 0,
          lifetime: 12,
          homing: false,
        },
      ],
      enemies: [createEnemy(EnemyKind.drone, { x: state.ship.pos.x, y: state.ship.pos.y + 200 })],
      ship: {
        ...state.ship,
        burstVel: { x: 200, y: -50 },
        moveOrder: { points: [{ x: 0, y: 0 }], index: 0 },
        escapeMode: { phase: EscapeModePhase.dash, timer: 1, heading: { x: 1, y: 0 } },
      },
    }

    const warped = beginWarp(state)

    // Portal sits exactly WARP.spawnAhead along the forward axis from the ship.
    expect(warped.portalPos.x).toBeCloseTo(state.ship.pos.x + state.forwardDir.x * WARP.spawnAhead)
    expect(warped.portalPos.y).toBeCloseTo(state.ship.pos.y + state.forwardDir.y * WARP.spawnAhead)
    expect(warped.phase).toBe(GamePhase.warping)
    expect(warped.warpTimer).toBe(WARP.maxDuration)
    expect(warped.warpFlashTimer).toBe(0)
    // Residual order / dodge kick / escape cleared so the cutscene flies clean.
    expect(warped.ship.burstVel).toEqual({ x: 0, y: 0 })
    expect(warped.ship.moveOrder).toBeNull()
    expect(warped.ship.escapeMode).toBeNull()
    // Enemies clear, but dropped loot rides the cutscene — now homing — to be
    // vacuumed to the ship during the fly-in rather than auto-banked. The calamity
    // field also rides along as UI instead of popping the instant the sector clears.
    expect(warped.enemies).toEqual([])
    expect(warped.collectibles).toHaveLength(1)
    expect(warped.collectibles[0].homing).toBe(true)
    expect(warped.hazards).toBe(state.hazards) // preserved, not wiped
    expect(warped.spaceMetal).toBe(2) // not banked yet — it flies in during the warp
  })

  // Regression: helpers + the helper factory used to ride the warp into the next
  // sector (and the shop), banking a free squad. The ship teleports away alone.
  it('clears all allies on the sector-clear warp', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, allies: [createAlly({ x: 0, y: 0 }), createAlly({ x: 10, y: 0 })] }
    expect(beginWarp(state).allies).toEqual([])
  })
})

describe('advanceWarp', () => {
  const warpingState = (warpTimer: number) => ({
    ...startGame(createInitialState(), ShipKind.fighter),
    phase: GamePhase.warping,
    warpTimer,
  })

  it('flies (no flash) while the safety timer has time remaining', () => {
    const { state, landed } = advanceWarp(warpingState(1.0), 0.016)
    expect(state.phase).toBe(GamePhase.warping)
    expect(state.warpTimer).toBeCloseTo(0.984)
    expect(state.warpFlashTimer).toBe(0) // no screen effect during the flight
    expect(landed).toBe(false)
  })

  // Regression: the sim is frozen during the warp, so death bursts used to stick
  // as a frozen "star" — advanceWarp must keep cosmetic animations ticking.
  it('keeps cosmetic animations (death anims + particles) playing during the warp', () => {
    const state = {
      ...warpingState(5),
      deathAnims: [createDeathAnim(createEnemy(EnemyKind.drone, { x: 0, y: 0 }))],
      particles: [createParticle({ x: 0, y: 0 }, { x: 0, y: 0 }, '#fff', 1, 2)],
    }
    const result = advanceWarp(state, 0.1)
    expect(result.state.deathAnims[0].elapsed).toBeCloseTo(0.1)
    expect(result.state.particles[0].elapsed).toBeCloseTo(0.1)
  })

  it('begins the flash (not completion) when the flight safety timer elapses', () => {
    const { state, landed } = advanceWarp(warpingState(0.01), 0.016)
    expect(state.phase).toBe(GamePhase.warping)
    expect(state.warpFlashTimer).toBeGreaterThan(0)
    expect(landed).toBe(false)
  })

  it('is a no-op outside the warping phase', () => {
    const playing = { ...startGame(createInitialState(), ShipKind.fighter), warpTimer: 5 }
    const { state, landed } = advanceWarp(playing, 0.5)
    expect(state).toBe(playing)
    expect(state.warpTimer).toBe(5)
    expect(landed).toBe(false)
  })

  it('flies the ship toward the portal each frame', () => {
    const s = warpingState(WARP.maxDuration)
    const before = Math.hypot(s.portalPos.x - s.ship.pos.x, s.portalPos.y - s.ship.pos.y)
    const { state } = advanceWarp(s, 0.1)
    const after = Math.hypot(
      state.portalPos.x - state.ship.pos.x,
      state.portalPos.y - state.ship.pos.y
    )
    expect(after).toBeLessThan(before)
  })

  it('starts the flash (not completion) when the ship reaches the portal', () => {
    const s = warpingState(WARP.maxDuration)
    // Park the ship right on the portal → the flash begins this frame.
    const atPortal = { ...s, ship: { ...s.ship, pos: { ...s.portalPos } } }
    const { state, landed } = advanceWarp(atPortal, 0.016)
    expect(landed).toBe(false)
    expect(state.phase).toBe(GamePhase.warping)
    expect(state.warpFlashTimer).toBeCloseTo(WARP.flashDuration)
  })

  it('completes into the upgrade screen once the flash elapses', () => {
    const s = { ...warpingState(WARP.maxDuration), warpFlashTimer: 0.01 }
    const { state, landed } = advanceWarp(s, 0.05)
    expect(landed).toBe(true)
    expect(state.phase).toBe(GamePhase.upgradeScreen)
  })

  it('vacuums dropped loot to the ship and banks it during the fly-in', () => {
    const base = warpingState(WARP.maxDuration)
    // A homing metal sitting on the ship → collected on the first vacuum tick.
    const metal = {
      id: 'm',
      kind: CollectibleKind.spaceMetal,
      pos: { ...base.ship.pos },
      vel: { x: 0, y: 0 },
      value: 3,
      elapsed: 0,
      lifetime: 12,
      homing: true,
    }
    const { state } = advanceWarp({ ...base, collectibles: [metal], spaceMetal: 0 }, 0.1)
    expect(state.spaceMetal).toBe(3)
    expect(state.collectibles).toHaveLength(0)
  })

  it('banks any loot still in flight when the warp completes (no loss)', () => {
    const base = { ...warpingState(WARP.maxDuration), warpFlashTimer: 0.01 }
    // Far enough that the vacuum can't reach it before the flash ends.
    const metal = {
      id: 'm',
      kind: CollectibleKind.spaceMetal,
      pos: { x: base.ship.pos.x + 5000, y: base.ship.pos.y },
      vel: { x: 0, y: 0 },
      value: 4,
      elapsed: 0,
      lifetime: 999,
      homing: true,
    }
    const { state, landed } = advanceWarp({ ...base, collectibles: [metal], spaceMetal: 0 }, 0.05)
    expect(landed).toBe(true)
    expect(state.spaceMetal).toBe(4) // safety sweep banked it
    expect(state.collectibles).toHaveLength(0)
  })
})

describe('applyUpgradeToState', () => {
  it('deducts currency and upgrades ability', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = { ...state, currency: 50 }
    const before = state.currency
    const upgraded = applyUpgradeToState(state, UpgradeId.meteoriteDamage)
    expect(upgraded.currency).toBeLessThan(before)
    expect(upgraded.upgrades[UpgradeId.meteoriteDamage].currentTier).toBe(1)
  })

  it('does nothing when insufficient currency', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = { ...state, currency: 0 }
    const upgraded = applyUpgradeToState(state, UpgradeId.meteoriteDamage)
    expect(upgraded.currency).toBe(0)
    expect(upgraded.upgrades[UpgradeId.meteoriteDamage].currentTier).toBe(0)
  })

  it('unlocking meteor makes it usable', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = { ...state, currency: 50 }
    const upgraded = applyUpgradeToState(state, UpgradeId.unlockMeteor)
    const meteor = upgraded.abilities.find((a) => a.kind === AbilityKind.meteor)
    expect(meteor!.unlocked).toBe(true)
  })

  it('assigns unlockedAt in unlock order; once set, the index stays stable', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = { ...state, currency: 1000 }
    // Meteorite always 0.
    const meteorite = state.abilities.find((a) => a.kind === AbilityKind.meteorite)
    expect(meteorite!.unlockedAt).toBe(0)

    // Unlock rocket → 1.
    state = applyUpgradeToState(state, UpgradeId.unlockRocket)
    expect(state.abilities.find((a) => a.kind === AbilityKind.rocket)!.unlockedAt).toBe(1)

    // Unlock black hole → 2.
    state = applyUpgradeToState(state, UpgradeId.unlockBlackHole)
    expect(state.abilities.find((a) => a.kind === AbilityKind.blackHole)!.unlockedAt).toBe(2)

    // Unlock meteor → 3. Rocket and black hole stay at 1 and 2.
    state = applyUpgradeToState(state, UpgradeId.unlockMeteor)
    expect(state.abilities.find((a) => a.kind === AbilityKind.meteor)!.unlockedAt).toBe(3)
    expect(state.abilities.find((a) => a.kind === AbilityKind.rocket)!.unlockedAt).toBe(1)
    expect(state.abilities.find((a) => a.kind === AbilityKind.blackHole)!.unlockedAt).toBe(2)

    // A non-unlock modifier purchase doesn't disturb existing indices.
    state = applyUpgradeToState(state, UpgradeId.meteoriteDamage)
    expect(state.abilities.find((a) => a.kind === AbilityKind.rocket)!.unlockedAt).toBe(1)
  })
})

describe('dev unlock helpers', () => {
  it('devUnlockWeapon unlocks a locked base ability (no cost)', () => {
    const state = createInitialState()
    expect(state.abilities.find((a) => a.kind === AbilityKind.meteor)!.unlocked).toBe(false)
    const next = devUnlockWeapon(state, AbilityKind.meteor)
    expect(next.abilities.find((a) => a.kind === AbilityKind.meteor)!.unlocked).toBe(true)
  })

  it('devGrantUltimate grants the ultimate and unlocks its row (no cost)', () => {
    const next = devGrantUltimate(createInitialState(), AbilityKind.meteorite)
    expect(next.ultimatesOwned).toContain(AbilityKind.cometShower)
    expect(next.abilities.find((a) => a.kind === AbilityKind.cometShower)!.unlocked).toBe(true)
  })

  it('devGrantUltimate is a no-op for an ability without an ultimate', () => {
    // Every base now offers an ultimate, so the no-op case is an ultimate itself.
    const state = createInitialState()
    expect(devGrantUltimate(state, AbilityKind.cometShower)).toBe(state)
  })
})

describe('rollLevelUpWeaponOffers', () => {
  // Regression: ultimate rows start locked, so they used to be eligible as
  // level-up weapon offers — but ultimates are bought via the shard economy and
  // must never appear in the unlock offers.
  it('never offers ultimate abilities', () => {
    const offers = rollLevelUpWeaponOffers(createAbilities(), 99, { count: 99 })
    expect(offers).not.toContain(AbilityKind.cometShower)
    expect(offers).not.toContain(AbilityKind.meteorShower)
    expect(offers.length).toBeGreaterThan(0)
  })

  // Regression: the pick used Math.random, so two rolls from the same rng seed
  // diverged — the offers couldn't be reproduced under test. The seeded rng must
  // drive the pick so a re-seed replays the same offers.
  it('is deterministic under a fixed seed (draws from the seeded rng, not Math.random)', () => {
    rng.reseed(7)
    const a = rollLevelUpWeaponOffers(createAbilities(), 99, { count: 3 })
    rng.reseed(7)
    const b = rollLevelUpWeaponOffers(createAbilities(), 99, { count: 3 })
    expect(a.length).toBe(3)
    expect(b).toEqual(a)
  })
})

describe('levelUpWeaponOffers', () => {
  function reachUpgradeScreen(state: ReturnType<typeof createInitialState>) {
    // Force the state into the wave-complete branch that triggers
    // GamePhase.upgradeScreen. Easiest path: jump to a wave that is a
    // multiple of WAVES_PER_LEVEL, wipe enemies/queue, then tick once.
    state = startGame(state, ShipKind.fighter)
    state = startNextWave(state)
    state = {
      ...state,
      wave: WAVES_PER_LEVEL,
      level: 1,
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 1, spawned: 1 },
    }
    // Clearing an upgrade wave warps first; completing the warp opens the shop
    // (which is where the offers are rolled).
    const cleared = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.meteorite,
      holdPos: null,
      isHolding: false,
    })
    return completeWarp(cleared)
  }

  it('rolls 2 distinct locked-weapon offers on entering upgrade screen', () => {
    const state = reachUpgradeScreen(createInitialState())
    expect(state.phase).toBe(GamePhase.upgradeScreen)
    expect(state.levelUpWeaponOffers.length).toBe(2)
    expect(new Set(state.levelUpWeaponOffers).size).toBe(2)
    for (const kind of state.levelUpWeaponOffers) {
      const ability = state.abilities.find((a) => a.kind === kind)!
      expect(ability.unlocked).toBe(false)
    }
  })

  it('purchasing one of the offered unlocks clears all offers', () => {
    let state = reachUpgradeScreen(createInitialState())
    const offered = state.levelUpWeaponOffers[0]
    const unlockId = (
      {
        [AbilityKind.meteor]: UpgradeId.unlockMeteor,
        [AbilityKind.blackHole]: UpgradeId.unlockBlackHole,
        [AbilityKind.rocket]: UpgradeId.unlockRocket,
        [AbilityKind.shield]: UpgradeId.unlockShield,
        [AbilityKind.sun]: UpgradeId.unlockSun,
        [AbilityKind.helper]: UpgradeId.unlockHelper,
        [AbilityKind.telekinesis]: UpgradeId.unlockTelekinesis,
        [AbilityKind.solarFlare]: UpgradeId.unlockSolarFlare,
      } as Partial<Record<AbilityKind, UpgradeId>>
    )[offered]!
    state = { ...state, currency: 1000 }
    state = applyUpgradeToState(state, unlockId)
    expect(state.levelUpWeaponOffers).toEqual([])
    expect(state.abilities.find((a) => a.kind === offered)!.unlocked).toBe(true)
  })

  it('purchasing a non-offered upgrade leaves offers intact', () => {
    let state = reachUpgradeScreen(createInitialState())
    const before = [...state.levelUpWeaponOffers]
    state = { ...state, currency: 1000 }
    state = applyUpgradeToState(state, UpgradeId.shipMaxHp)
    expect(state.levelUpWeaponOffers).toEqual(before)
  })
})

describe('helper weapons in GameState', () => {
  it('starts a run with only bullet unlocked', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    expect(state.unlockedWeapons).toEqual([HelperWeaponKind.bullet])
  })

  it('buying a helper-weapon unlock pushes the kind into unlockedWeapons', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, currency: 1000 }
    state = applyUpgradeToState(state, UpgradeId.unlockLaser)
    expect(state.unlockedWeapons).toContain(HelperWeaponKind.laser)
  })

  it('buying the same unlock twice does not duplicate the kind in unlockedWeapons', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, currency: 1000 }
    state = applyUpgradeToState(state, UpgradeId.unlockLaser)
    // applyUpgradeToState rejects a second purchase past the single tier, but
    // we still want the array stable if it ever ran twice.
    const beforeCount = state.unlockedWeapons.filter((k) => k === HelperWeaponKind.laser).length
    state = applyUpgradeToState(state, UpgradeId.unlockLaser)
    const afterCount = state.unlockedWeapons.filter((k) => k === HelperWeaponKind.laser).length
    expect(afterCount).toBe(beforeCount)
  })
})

// These tests catch a class of bugs where updateGameState mutates a local
// variable but forgets to thread it through the returned state. `...state`
// in the return statement silently provides every required GameState field,
// so TypeScript can't detect a missing field — only behavioral tests can.
// Any future scalar/array field added to GameState that is locally mutated
// inside updateGameState should get a similar test below.
describe('updateGameState — state field round-trip persistence', () => {
  function injectCollectible(
    state: ReturnType<typeof createInitialState>,
    collectible: ReturnType<typeof createInitialState>['collectibles'][number]
  ) {
    return { ...state, collectibles: [...state.collectibles, collectible] }
  }

  it('clicking on space metal increments state.spaceMetal in the returned state', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = injectCollectible(state, {
      id: 'metal-1',
      kind: CollectibleKind.spaceMetal,
      pos: { ...state.ship.pos },
      vel: { x: 0, y: 0 },
      value: 1,
      elapsed: 0,
      lifetime: 12,
      homing: false,
    })

    const before = state.spaceMetal
    state = updateGameState(state, 1 / 60, {
      clicks: [{ ...state.ship.pos }],
      selectedAbility: null,
    })

    expect(state.spaceMetal).toBe(before + 1)
  })

  it('clicked space metal is removed from state.collectibles in the returned state', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = injectCollectible(state, {
      id: 'metal-1',
      kind: CollectibleKind.spaceMetal,
      pos: { ...state.ship.pos },
      vel: { x: 0, y: 0 },
      value: 1,
      elapsed: 0,
      lifetime: 12,
      homing: false,
    })

    state = updateGameState(state, 1 / 60, {
      clicks: [{ ...state.ship.pos }],
      selectedAbility: null,
    })

    expect(state.collectibles.find((c) => c.id === 'metal-1')).toBeUndefined()
  })

  it('state.spaceMetal persists across many frames after being incremented', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = injectCollectible(state, {
      id: 'metal-1',
      kind: CollectibleKind.spaceMetal,
      pos: { ...state.ship.pos },
      vel: { x: 0, y: 0 },
      value: 1,
      elapsed: 0,
      lifetime: 12,
      homing: false,
    })

    state = updateGameState(state, 1 / 60, {
      clicks: [{ ...state.ship.pos }],
      selectedAbility: null,
    })
    expect(state.spaceMetal).toBe(1)

    for (let i = 0; i < 60; i++) {
      state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    }
    expect(state.spaceMetal).toBe(1)
  })

  it('power orb at the ship is consumed: removed from collectibles, power increases', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, power: 50 }
    state = injectCollectible(state, {
      id: 'orb-1',
      kind: CollectibleKind.powerOrb,
      pos: { x: state.ship.pos.x, y: state.ship.pos.y },
      vel: { x: 0, y: 0 },
      value: 10,
      elapsed: 1,
      lifetime: 12,
      homing: true,
    })

    state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })

    expect(state.collectibles.find((c) => c.id === 'orb-1')).toBeUndefined()
    expect(state.power).toBeGreaterThan(50)
  })

  it('uncollected power orbs remain in state.collectibles across frames', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = injectCollectible(state, {
      id: 'far-orb',
      kind: CollectibleKind.powerOrb,
      pos: { x: 50, y: 50 },
      vel: { x: 0, y: 0 },
      value: 5,
      elapsed: 0,
      lifetime: 12,
      homing: false,
    })

    state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    expect(state.collectibles.find((c) => c.id === 'far-orb')).toBeDefined()
  })

  it('manually-set spaceMetal value is preserved through a tick (no clicks)', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, spaceMetal: 7 }

    state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    expect(state.spaceMetal).toBe(7)
  })

  it('state.bossSelection survives many frames unchanged', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const sentinel = { nextBoss: EnemyKind.phaseShifter, pool: [EnemyKind.voidWorm] }
    state = { ...state, bossSelection: sentinel }

    for (let i = 0; i < 60; i++) {
      state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    }
    expect(state.bossSelection).toEqual(sentinel)
  })

  it('scalar field invariant: spaceMetal only increases when a metal is collected', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, spaceMetal: 3 }

    // 60 frames of idle play — no metal clicks, no metal in state
    for (let i = 0; i < 60; i++) {
      state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    }

    expect(state.spaceMetal).toBe(3)
  })

  it('array field invariant: collectibles spawned by kills appear in the returned state', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })

    // The ship no longer auto-attacks, so kill an enemy with a Meteorite. Keep it
    // far and stationary so the strike lands reliably and the dropped orb stays
    // uncollected in state.collectibles.
    if (state.enemies.length > 0) {
      const target = state.enemies[0]
      const enemyPos = { x: state.ship.pos.x + 600, y: state.ship.pos.y }
      state = { ...state, enemies: [{ ...target, hp: 1, speed: 0, spawnIn: 0, pos: enemyPos }] }

      // Cast Meteorite at the enemy, then tick past its strike delay + orb spawn.
      state = updateGameState(state, 0.05, {
        clicks: [enemyPos],
        selectedAbility: AbilityKind.meteorite,
      })
      for (let i = 0; i < 15; i++) {
        state = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
      }

      expect(state.collectibles.length).toBeGreaterThan(0)
      expect(state.score).toBeGreaterThan(0)
    }
  })

  it('state.kills increments when an enemy is destroyed, alongside score', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })

    if (state.enemies.length > 0) {
      const target = state.enemies[0]
      const enemyPos = { x: state.ship.pos.x + 600, y: state.ship.pos.y }
      // One stationary, 1-HP enemy; kill it with a Meteorite and tick past the strike.
      state = {
        ...state,
        kills: 0,
        score: 0,
        enemies: [{ ...target, hp: 1, speed: 0, spawnIn: 0, pos: enemyPos }],
      }
      state = updateGameState(state, 0.05, {
        clicks: [enemyPos],
        selectedAbility: AbilityKind.meteorite,
      })
      for (let i = 0; i < 15; i++) {
        state = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
      }

      expect(state.kills).toBe(1)
      expect(state.score).toBeGreaterThan(0)
    }
  })

  it('state.kills stays put across idle frames where nothing dies', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // Empty field + totalWaveEnemies 0 keeps it playing with nothing to kill.
    state = {
      ...state,
      kills: 5,
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 0, waveTimer: 0 },
    }
    for (let i = 0; i < 30; i++) {
      state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    }
    expect(state.kills).toBe(5)
  })

  // Regression: the wave-clear early-return spread `...state` but forgot to thread
  // `escapeTrailAccumulator`, so the frame's escape-trail update was lost whenever a
  // wave ended mid-dash. The clear now flows straight into the next wave, which must
  // still carry the accumulator through (startNextWave spreads it, no reset). A
  // returned value of 0 (the stale frame-start value) means the field was dropped.
  it('escapeTrailAccumulator threads through the wave-clear auto-advance', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // Ship mid-dash so tickEscapeMode advances the accumulator this frame.
    state = {
      ...state,
      phase: GamePhase.playing,
      escapeTrailAccumulator: 0,
      ship: {
        ...state.ship,
        escapeMode: { phase: EscapeModePhase.dash, timer: 1, heading: { x: 1, y: 0 } },
      },
      // Force the wave-complete branch: nothing left to spawn or fight.
      wave: 1,
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 1, spawned: 1 },
    }

    const dt = 0.016
    const expected = tickEscapeMode(state.ship, dt, state.escapeTrailAccumulator).trailAccumulator
    expect(expected).toBeGreaterThan(0) // guards against a vacuous test

    state = updateGameState(state, dt, { clicks: [], selectedAbility: null })

    expect(state.phase).toBe(GamePhase.playing)
    expect(state.wave).toBe(2)
    expect(state.escapeTrailAccumulator).toBeCloseTo(expected)
  })

  it('waveElapsed accumulates dt across frames in the returned state', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // The escalation clock only runs once the wave is fully spawned, so drain the
    // queue; keep one enemy alive (far off) so the wave stays in play across frames.
    const enemy = {
      ...createEnemy(EnemyKind.drone, { x: state.ship.pos.x + 800, y: state.ship.pos.y }),
      hp: 1000,
    }
    state = {
      ...state,
      enemies: [enemy],
      spawn: { ...state.spawn, queue: [], spawned: state.spawn.total, waveTimer: 0 },
    }

    const dt = 1 / 60
    const before = state.spawn.elapsed
    for (let i = 0; i < 3; i++) {
      state = updateGameState(state, dt, { clicks: [], selectedAbility: null })
    }

    expect(state.spawn.elapsed).toBeCloseTo(before + 3 * dt)
  })

  // A mid-sector clear auto-advances into the next wave: startNextWave lays down a
  // fresh spawn slice (new queue, elapsed reset to 0, an inter-wave delay before
  // enemies arrive) rather than freezing on a wave-complete screen.
  it('mid-sector clear lays down a fresh spawn for the next wave', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // Force the clear branch: nothing left to spawn or fight; mid-sector wave (1).
    state = {
      ...state,
      phase: GamePhase.playing,
      wave: 1,
      enemies: [],
      spawn: { ...state.spawn, elapsed: 5, queue: [], total: 1, spawned: 1 },
    }

    const dt = 0.016
    state = updateGameState(state, dt, { clicks: [], selectedAbility: null })

    expect(state.phase).toBe(GamePhase.playing)
    expect(state.wave).toBe(2)
    expect(state.spawn.elapsed).toBe(0)
    expect(state.spawn.spawned).toBe(0)
    expect(state.spawn.queue.length).toBeGreaterThan(0)
    expect(state.spawn.waveTimer).toBeGreaterThan(0)
  })

  // wormContactCooldown is a ship sub-field ticked toward 0 each frame (game-loop
  // subtracts dt). Guards that it survives the tick (a stale `...state`/`...ship` spread
  // would drop it) and decays while staying finite — a value resumed as undefined from
  // an old save would surface here as NaN, silently disabling the worm contact i-frame.
  it('ship.wormContactCooldown decays by dt and stays finite across a tick', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, ship: { ...state.ship, wormContactCooldown: 0.5 } }

    const dt = 1 / 60
    state = updateGameState(state, dt, { clicks: [], selectedAbility: null })

    expect(state.ship.wormContactCooldown).toBeCloseTo(0.5 - dt)
    expect(Number.isFinite(state.ship.wormContactCooldown)).toBe(true)
  })

  // Companion guard for the general post-hit i-frame: same tick-toward-0 contract,
  // so a stale `...state`/`...ship` spread would drop it and a save resumed with it
  // undefined would surface here as NaN, wedging damage immunity on forever.
  it('ship.damageIFrame decays by dt and stays finite across a tick', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, ship: { ...state.ship, damageIFrame: 0.5 } }

    const dt = 1 / 60
    state = updateGameState(state, dt, { clicks: [], selectedAbility: null })

    expect(state.ship.damageIFrame).toBeCloseTo(0.5 - dt)
    expect(Number.isFinite(state.ship.damageIFrame)).toBe(true)
  })

  // Spawn a Void Worm head + its linked segment chain far from the ship, pinned in
  // windup (the head stalls in place) so positionChain holds the body steady across a
  // meteorite strike window. Returns the head and segments ready to inject into state.
  function frozenWorm(shipPos: { x: number; y: number }) {
    const ctx = { shipPos, worldSize: WORLD_SIZE }
    const spawned = updateBossAI(
      [createEnemy(EnemyKind.voidWorm, { x: shipPos.x + 600, y: shipPos.y })],
      0.016,
      ctx
    )
    const headBase = spawned.enemies.find((e) => e.kind === EnemyKind.voidWorm)!
    const runtime = getBossRuntime(headBase, EnemyKind.voidWorm)!
    const head = { ...headBase, boss: { ...runtime, stage: WormStage.windup, stageTimer: 99 } }
    return { head, segments: spawned.newEnemies }
  }

  // Wiring of miniWormsFromSegmentDeaths into updateGameState: a body segment killed in
  // combat this frame erupts into a mini worm appended to state.enemies.
  it('a combat-killed Void Worm segment erupts into a mini worm in the returned state', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)

    const { head, segments } = frozenWorm(state.ship.pos)
    // Target the chain's tail so the blast can't also clip the head; only it has lethal
    // HP, neighbours over-tanked so the same strike leaves them alive.
    const targetIndex = segments.length - 1
    const segs = segments.map((s, i) => ({ ...s, hp: i === targetIndex ? 1 : 1000 }))
    state = { ...state, enemies: [head, ...segs] }

    // Settle one frame (head frozen → positions stable), then strike the tail segment
    // and tick past the meteorite's impact delay.
    state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    const target = state.enemies.find((e) => e.id === segs[targetIndex].id)!
    state = updateGameState(state, 0.05, {
      clicks: [{ ...target.pos }],
      selectedAbility: AbilityKind.meteorite,
    })
    for (let i = 0; i < 12; i++) {
      state = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
    }

    expect(state.enemies.some((e) => e.id === segs[targetIndex].id)).toBe(false)
    expect(state.enemies.some((e) => e.kind === EnemyKind.miniVoidWorm)).toBe(true)
  })

  // Wiring of orphanedSegmentIds into updateGameState: killing the head culls its
  // remaining segments with it — and, unlike a segment combat-kill, erupts no mini worms.
  it('killing the Void Worm head culls its segments and spawns no mini worms', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)

    const { head, segments } = frozenWorm(state.ship.pos)
    // Head at 1 HP dies even through the body's damage shield (0.3 × strike damage);
    // segments over-tanked so the blast can't kill them — only the head-death cull can.
    state = {
      ...state,
      enemies: [{ ...head, hp: 1 }, ...segments.map((s) => ({ ...s, hp: 1000 }))],
    }

    state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    const liveHead = state.enemies.find((e) => e.kind === EnemyKind.voidWorm)!
    state = updateGameState(state, 0.05, {
      clicks: [{ ...liveHead.pos }],
      selectedAbility: AbilityKind.meteorite,
    })
    for (let i = 0; i < 12; i++) {
      state = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
    }

    expect(state.enemies.some((e) => e.kind === EnemyKind.voidWorm)).toBe(false)
    expect(state.enemies.some((e) => e.kind === EnemyKind.wormSegment)).toBe(false)
    expect(state.enemies.some((e) => e.kind === EnemyKind.miniVoidWorm)).toBe(false)
  })
})

// moveChase smooths velocity toward the chase target. The tank's chase vector
// would otherwise flip every frame because the ship is on a Lissajous patrol
// that reverses direction frequently. These tests guard the smoothing — a
// regression to "snap velocity each frame" would produce instant 180° flips.
describe('updateGameState — chase-movement smoothing (tank behaviour)', () => {
  it('a chasing enemy moves toward the ship over one tick', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })

    state = {
      ...state,
      enemies: state.enemies.map((e) => ({
        ...e,
        pos: { x: state.ship.pos.x, y: state.ship.pos.y + 800 },
        vel: { x: 0, y: 0 },
      })),
    }

    const distBefore = Math.abs(state.enemies[0].pos.y - state.ship.pos.y)
    const next = updateGameState(state, 0.5, { clicks: [], selectedAbility: null })
    const after = next.enemies.find((e) => e.id === state.enemies[0].id)
    if (after) {
      const distAfter = Math.abs(after.pos.y - next.ship.pos.y)
      expect(distAfter).toBeLessThan(distBefore)
    }
  })

  it('chase velocity does not snap to the new target in a single frame', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })

    // A drone (chase movement) moving right (+x) at full speed, ship to the LEFT.
    // Explicit drone — wave 1 can also spawn a dasher, which uses dash movement,
    // not the chase smoothing this test measures.
    const chaser = {
      ...createEnemy(EnemyKind.drone, { x: state.ship.pos.x + 200, y: state.ship.pos.y }),
      speed: 40,
      vel: { x: 40, y: 0 },
    }
    state = { ...state, enemies: [chaser] }

    const next = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    const after = next.enemies.find((e) => e.id === chaser.id)
    // After ONE frame: chase target is -40 (ship is to the left). Without
    // smoothing the snapped vel would be -40 exactly. With smoothing it's
    // between the old (+40) and the target (-40) — i.e. closer to +40 than
    // to -40 for a slow turn rate.
    if (after) {
      expect(after.vel.x).toBeGreaterThan(-40)
      expect(after.vel.x).toBeLessThan(40)
      // Slow enemy (speed=40) → turn rate = 40/30 ≈ 1.33/s →
      // alpha at dt=0.016 ≈ 0.021. Expected vel ≈ 40 + (-40-40)*0.021 ≈ 38.3.
      // Just assert it's still strongly positive (didn't flip).
      expect(after.vel.x).toBeGreaterThan(0)
    }
  })

  it('a faster enemy turns more quickly than a slower one', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })

    // Explicitly a drone (chase movement). Wave 1 can also spawn a dasher, which
    // uses dash movement, not the smoothed chase turn-rate this test measures.
    const baseEnemy = createEnemy(EnemyKind.drone, {
      x: state.ship.pos.x + 200,
      y: state.ship.pos.y,
    })
    const slowState = {
      ...state,
      enemies: [
        {
          ...baseEnemy,
          id: 'slow',
          speed: 40,
          pos: { x: state.ship.pos.x + 200, y: state.ship.pos.y },
          vel: { x: 40, y: 0 },
        },
      ],
    }
    const fastState = {
      ...state,
      enemies: [
        {
          ...baseEnemy,
          id: 'fast',
          speed: 150,
          pos: { x: state.ship.pos.x + 200, y: state.ship.pos.y },
          vel: { x: 150, y: 0 },
        },
      ],
    }

    const slowAfter = updateGameState(slowState, 0.05, { clicks: [], selectedAbility: null })
    const fastAfter = updateGameState(fastState, 0.05, { clicks: [], selectedAbility: null })

    // Both started at +speed; target is -speed. Fast enemy should have rotated
    // its velocity further toward the negative direction than the slow one,
    // i.e. velMagOverSpeedRatio is lower (more turned) for the fast enemy.
    const slowAt = slowAfter.enemies.find((e) => e.id === 'slow')
    const fastAt = fastAfter.enemies.find((e) => e.id === 'fast')
    if (slowAt && fastAt) {
      const slowRatio = slowAt.vel.x / 40
      const fastRatio = fastAt.vel.x / 150
      // slowRatio still ~+0.93, fastRatio ~+0.78 — fast turned more.
      expect(fastRatio).toBeLessThan(slowRatio)
    }
  })
})

// updateGameState relies on phase-gating to halt the game when paused. These
// tests guard that a paused game truly stops simulating — no enemy spawns,
// no collectible collection, no power regen, no projectiles moving — so any
// future refactor that bypasses the phase guard is caught immediately.
describe('updateGameState — paused phase halts simulation', () => {
  it('returns the same state object unchanged when phase === paused', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, phase: GamePhase.paused }

    const result = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    expect(result).toBe(state)
  })

  it('queued enemies do not spawn while paused', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const queueBefore = state.spawn.queue.length
    state = { ...state, phase: GamePhase.paused, spawn: { ...state.spawn, waveTimer: 0 } }

    for (let i = 0; i < 240; i++) {
      state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    }

    expect(state.spawn.queue.length).toBe(queueBefore)
    expect(state.enemies.length).toBe(0)
    expect(state.spawn.spawned).toBe(0)
  })

  it('power orbs at the ship are not collected while paused', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = {
      ...state,
      phase: GamePhase.paused,
      power: 50,
      collectibles: [
        {
          id: 'orb-paused',
          kind: CollectibleKind.powerOrb,
          pos: { x: state.ship.pos.x, y: state.ship.pos.y },
          vel: { x: 0, y: 0 },
          value: 10,
          elapsed: 1,
          lifetime: 12,
          homing: true,
        },
      ],
    }

    for (let i = 0; i < 30; i++) {
      state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    }

    expect(state.power).toBe(50)
    expect(state.collectibles.find((c) => c.id === 'orb-paused')).toBeDefined()
  })

  it('does not regenerate power while paused', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, phase: GamePhase.paused, power: 100 }

    for (let i = 0; i < 60; i++) {
      state = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    }

    expect(state.power).toBe(100)
  })
})

// The wave delay (waveTimer > 0) is meant to delay the FIRST enemy spawn of
// the next wave — not to freeze the whole simulation. These tests guard that
// in-flight effects and collectibles keep moving through the delay, so e.g.
// a meteor launched at the end of one wave still descends and detonates
// during the run-up to the next wave.
describe('updateGameState — wave delay only gates spawning', () => {
  it('in-flight meteor strikes keep advancing during the wave delay', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    // Construct a state mimicking the moment right after "Next Wave": waveTimer
    // is positive (1s for wave 2+), an effect is in flight from the prior wave.
    state = {
      ...state,
      wave: 2,
      spawn: { ...state.spawn, waveTimer: 1 },
      activeEffects: [
        {
          id: 'mid-flight-meteor',
          kind: EffectKind.meteorStrike,
          pos: { x: 1500, y: 1500 },
          elapsed: 0,
          duration: 0.5,
          delay: 0.5,
          damage: 60,
          aoeRadius: 100,
        },
      ],
    }

    const before = state.activeEffects[0].elapsed
    const next = updateGameState(state, 0.1, { clicks: [], selectedAbility: null })
    const after = next.activeEffects.find((e) => e.id === 'mid-flight-meteor')
    expect(after).toBeDefined()
    expect(after!.elapsed).toBeGreaterThan(before)
  })

  it('power orbs in flight keep homing during the wave delay', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = {
      ...state,
      wave: 2,
      spawn: { ...state.spawn, waveTimer: 1 },
      collectibles: [
        {
          id: 'mid-flight-orb',
          kind: CollectibleKind.powerOrb,
          pos: { x: state.ship.pos.x + 50, y: state.ship.pos.y },
          vel: { x: -50, y: 0 },
          value: 5,
          elapsed: 1,
          lifetime: 12,
          homing: true,
        },
      ],
    }

    const before = state.collectibles[0].pos.x
    const next = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
    const after = next.collectibles.find((c) => c.id === 'mid-flight-orb')
    if (after) {
      expect(after.pos.x).toBeLessThan(before)
    } else {
      // Acceptable: orb may have been collected this frame
      expect(next.power).toBeGreaterThan(state.power)
    }
  })

  it('the wave delay still prevents enemies from spawning', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, wave: 2, spawn: { ...state.spawn, waveTimer: 1, timer: 0 } }
    const queueBefore = state.spawn.queue.length

    const next = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })

    expect(next.spawn.queue.length).toBe(queueBefore)
    expect(next.enemies.length).toBe(0)
    expect(next.spawn.spawned).toBe(0)
  })

  it('the wave timer decrements down to zero', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = { ...state, wave: 2, spawn: { ...state.spawn, waveTimer: 0.5 } }

    const next = updateGameState(state, 0.1, { clicks: [], selectedAbility: null })
    expect(next.spawn.waveTimer).toBeCloseTo(0.4, 5)
  })
})

// The bomber's defining mechanic is its on-death explosion. It must fire on
// EVERY death path — including the most common one, dying by ramming the ship
// (handled by resolveEnemyShipCollisions, separate from ability/projectile
// kills). A regression here would silently reduce the bomber to its trivial
// contact damage.
describe('updateGameState — bomber explodes on death (including by ramming)', () => {
  it('a bomber killed by ramming the ship deals its explosion AoE, not just contact', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)

    const shipPos = state.ship.pos
    // A bomber sitting on the ship with effectively unkillable HP, so the only
    // way it leaves this frame is by ramming — exercising the ship-collision
    // death path (not the projectile/ability paths).
    state = {
      ...state,
      spawn: { ...state.spawn, queue: [], waveTimer: 0 },
      projectiles: [],
      enemies: [{ ...createEnemy(EnemyKind.bomber, { x: shipPos.x, y: shipPos.y }), hp: 100000 }],
    }

    const before = state.ship.hp + state.ship.shield
    const next = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })

    // The bomber is destroyed by the ram...
    expect(next.enemies.some((e) => e.kind === EnemyKind.bomber)).toBe(false)
    // ...and the ship took at least the explosion AoE on top of contact damage.
    // Pre-fix this path skipped resolveDeathEffects, so hpLost was only the
    // bomber's contact damage (well under explosionDamage).
    const hpLost = before - (next.ship.hp + next.ship.shield)
    expect(hpLost).toBeGreaterThanOrEqual(ENEMY_STATS.bomber.explosionDamage)
  })
})

// Swarm enemies weave side-to-side. That oscillation must be driven by the
// enemy's own (speed-scaled) age — game time — not the wall clock, so it stays
// deterministic, testable, and in sync with the game-speed setting. A
// regression to Date.now() would make the path independent of enemy.age.
describe('updateGameState — swarm weave is driven by game time, not wall-clock', () => {
  it('the weave reads enemy.age (twins differing only in age move differently)', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const pos = { x: state.ship.pos.x + 300, y: state.ship.pos.y }
    // Two swarm "twins": identical id (→ identical phase offset) and start
    // position, differing only in age. Processed in ONE tick (shared Date.now),
    // age is the only thing that can make them diverge — and the age-driven
    // weave does. A wall-clock weave would move them identically.
    const twinA = { ...createEnemy(EnemyKind.swarm, pos), id: 'twin', age: 0 }
    const twinB = { ...createEnemy(EnemyKind.swarm, pos), id: 'twin', age: 0.6 }
    state = {
      ...state,
      spawn: { ...state.spawn, queue: [], waveTimer: 0 },
      enemies: [twinA, twinB],
    }

    const next = updateGameState(state, 1 / 60, { clicks: [], selectedAbility: null })
    const [a, b] = next.enemies
    expect(a.pos.x !== b.pos.x || a.pos.y !== b.pos.y).toBe(true)
  })

  it('advances enemy age by the (speed-scaled) dt each tick', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const swarm = {
      ...createEnemy(EnemyKind.swarm, { x: state.ship.pos.x + 300, y: state.ship.pos.y }),
      age: 0,
    }
    state = { ...state, spawn: { ...state.spawn, queue: [], waveTimer: 0 }, enemies: [swarm] }
    const next = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
    expect(next.enemies.find((e) => e.id === swarm.id)!.age).toBeCloseTo(0.05, 5)
  })
})

// A bomber's death explosion damages the ship if it's within range. The
// shield should eat the blast ONLY when the ship is INSIDE the dome AND the
// bomber is OUTSIDE the dome — every other combination still hurts.
describe('updateGameState — shield blocks bomber explosions', () => {
  function shieldEffect(centerOn: { x: number; y: number }, radius = 120) {
    return {
      id: 'test-shield',
      kind: EffectKind.shield,
      pos: { x: centerOn.x, y: centerOn.y },
      elapsed: 0,
      duration: 6,
      radius,
      grandfatheredEnemyIds: [] as string[],
    }
  }

  it('BLOCKS when ship is inside and bomber is outside', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const bomber = {
      ...createEnemy(EnemyKind.bomber, { x: state.ship.pos.x + 30, y: state.ship.pos.y }),
      // hp 0 so it explodes on frame one — the ship no longer auto-attacks to kill it.
      hp: 0,
    }
    state = {
      ...state,
      ship: { ...state.ship, hp: 100, shield: 0 },
      enemies: [bomber],
      activeEffects: [...state.activeEffects, shieldEffect(state.ship.pos, 20)],
    }
    for (let i = 0; i < 30 && state.enemies.length > 0; i++) {
      state = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
    }
    expect(state.ship.hp).toBe(100)
  })

  it('does NOT block when bomber is inside the same shield as the ship', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const bomber = {
      ...createEnemy(EnemyKind.bomber, { x: state.ship.pos.x + 30, y: state.ship.pos.y }),
      // hp 0 so it explodes on frame one — the ship no longer auto-attacks to kill it.
      hp: 0,
    }
    // Grandfather the bomber so the shield doesn't push it out — we want to
    // exercise the "bomber inside dome" branch of resolveDeathEffects.
    const shield = { ...shieldEffect(state.ship.pos, 200), grandfatheredEnemyIds: [bomber.id] }
    state = {
      ...state,
      ship: { ...state.ship, hp: 100, shield: 0 },
      enemies: [bomber],
      activeEffects: [...state.activeEffects, shield],
    }
    for (let i = 0; i < 30 && state.enemies.length > 0; i++) {
      state = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
    }
    expect(state.ship.hp).toBeLessThan(100)
  })

  it('does NOT block when ship is outside the shield', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    const bomber = {
      ...createEnemy(EnemyKind.bomber, { x: state.ship.pos.x + 30, y: state.ship.pos.y }),
      // hp 0 so it explodes on frame one — the ship no longer auto-attacks to kill it.
      hp: 0,
    }
    state = {
      ...state,
      ship: { ...state.ship, hp: 100, shield: 0 },
      enemies: [bomber],
      activeEffects: [
        ...state.activeEffects,
        shieldEffect({ x: state.ship.pos.x + 1000, y: state.ship.pos.y }, 120),
      ],
    }
    for (let i = 0; i < 30 && state.enemies.length > 0; i++) {
      state = updateGameState(state, 0.05, { clicks: [], selectedAbility: null })
    }
    expect(state.ship.hp).toBeLessThan(100)
  })
})

describe('swept bullet collision — regression', () => {
  // At dt=0.1 (MAX_DT), a bullet at speed 400 moves 40 units. An enemy with
  // radius 10 and combined radius 14 can be skipped by the old point check if
  // the bullet starts 25 units before the enemy and lands 15 units past it —
  // point distance 15 > 14, so point check misses. Swept check catches it.
  it('bullet jumps over thin enemy without swept check, catches it with swept check', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)

    const enemyX = 1600 // fixed x coordinate (far from ship at 1500)
    // Enemy is stationary (speed=0 so it doesn't move during the tick)
    const enemy = { ...createEnemy(EnemyKind.drone, { x: enemyX, y: 1500 }), speed: 0 }

    // Bullet starts 25 units behind the enemy, moves +x at 400 units/s
    // After dt=0.1: moves 40 units, landing 15 units past the enemy.
    // Point check: dist(1640, 1600) = 40 — wait, let me recalculate.
    // start=1575, end=1615, enemy=1600: dist(end, enemy) = 15 > combined 14 → point check MISSES.
    const bulletStart = { x: enemyX - 25, y: 1500 }
    const proj = createProjectile(
      bulletStart,
      { x: enemyX + 100, y: 1500 },
      ProjectileOwner.ship,
      10
    )

    state = {
      ...state,
      enemies: [enemy],
      projectiles: [proj],
      spawn: { ...state.spawn, queue: [] },
    }
    state = updateGameState(state, 0.1, { clicks: [], selectedAbility: null })

    const surviving = state.enemies.find((e) => e.id === enemy.id)
    expect(!surviving || surviving.hp < enemy.hp).toBe(true)
  })
})

describe('Helper ability', () => {
  function makeUnlockedState() {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = applyUpgradeToState({ ...state, currency: 999 }, UpgradeId.unlockHelper)
    return state
  }

  it('spawns an ally when helper ability is activated', () => {
    let state = makeUnlockedState()
    // totalWaveEnemies=0 prevents wave-complete from firing with empty enemies
    state = { ...state, enemies: [], spawn: { ...state.spawn, queue: [], total: 0 } }
    const target = { x: state.ship.pos.x + 100, y: state.ship.pos.y }
    state = updateGameState(state, 0.016, {
      clicks: [target],
      selectedAbility: AbilityKind.helper,
    })
    expect(state.allies.length).toBe(1)
  })

  it('ally fires a projectile when an enemy is in range', () => {
    let state = makeUnlockedState()
    const allySpawnPos = { x: state.ship.pos.x + 50, y: state.ship.pos.y }
    state = { ...state, spawn: { ...state.spawn, total: 0, queue: [] } }
    state = updateGameState(state, 0.016, {
      clicks: [allySpawnPos],
      selectedAbility: AbilityKind.helper,
    })
    // Place enemy near ally, within attackRange
    const allyPos = state.allies[0]?.pos ?? allySpawnPos
    // Within the ally's attackRange (200) but far enough that its shot doesn't
    // reach — and get consumed by — the enemy within the tick.
    const enemy = createEnemy(EnemyKind.drone, { x: allyPos.x + 150, y: allyPos.y })
    state = { ...state, enemies: [enemy] }
    const projsBefore = state.projectiles.length
    state = updateGameState(state, 0.1, { clicks: [], selectedAbility: AbilityKind.helper })
    expect(state.projectiles.length).toBeGreaterThan(projsBefore)
  })

  it('ally is removed when HP decay drops its hp to 0', () => {
    let state = makeUnlockedState()
    state = { ...state, enemies: [], spawn: { ...state.spawn, queue: [], total: 0 } }
    const target = { x: state.ship.pos.x + 50, y: state.ship.pos.y }
    state = updateGameState(state, 0.016, {
      clicks: [target],
      selectedAbility: AbilityKind.helper,
    })
    expect(state.allies.length).toBe(1)
    const maxHp = state.allies[0].maxHp
    // Advance enough seconds for steady HP decay to exhaust hp. Loop because
    // MAX_DT caps each tick.
    let elapsed = 0
    const lifetimeBudget = maxHp + 5
    while (elapsed < lifetimeBudget && state.allies.length > 0) {
      state = updateGameState(state, 0.1, { clicks: [], selectedAbility: null })
      elapsed += 0.1
    }
    expect(state.allies.length).toBe(0)
  })

  it('ally HP is reduced by enemy projectiles', () => {
    let state = makeUnlockedState()
    const allyPos = { x: 100, y: 100 }
    // totalWaveEnemies=0 prevents the wave-complete check from firing when enemies=[]
    state = { ...state, enemies: [], spawn: { ...state.spawn, queue: [], total: 0 } }
    state = updateGameState(state, 0.016, {
      clicks: [allyPos],
      selectedAbility: AbilityKind.helper,
    })
    expect(state.allies.length).toBe(1)
    const allyMaxHp = state.allies[0].maxHp
    // Stationary projectile at exact ally position — guaranteed overlap every tick
    const proj = {
      ...createProjectile(allyPos, { x: allyPos.x + 1, y: allyPos.y }, ProjectileOwner.enemy, 5),
      vel: { x: 0, y: 0 },
      pos: { ...allyPos },
      prevPos: { ...allyPos },
    }
    state = { ...state, projectiles: [proj], allies: [{ ...state.allies[0], pos: { ...allyPos } }] }
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    const anyAllyTookDamage =
      state.allies.some((a) => a.hp < allyMaxHp) || state.allies.length === 0
    expect(anyAllyTookDamage).toBe(true)
  })
})

describe('Telekinesis ability', () => {
  function makeTKState() {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = applyUpgradeToState({ ...state, currency: 999 }, UpgradeId.unlockTelekinesis)
    // armSeconds * powerPerSec = 1 * 20 = 20. Give plenty.
    return { ...state, power: 500 }
  }

  it('pushes enemies inside the radius radially and leaves far enemies alone', () => {
    let state = makeTKState()
    const cursorPos = { x: state.ship.pos.x + 100, y: state.ship.pos.y }
    // Stationary enemies so chase movement doesn't pollute the assertion.
    const nearEnemy = {
      ...createEnemy(EnemyKind.drone, { x: cursorPos.x + 30, y: cursorPos.y }),
      speed: 0,
    }
    const farEnemy = {
      ...createEnemy(EnemyKind.drone, {
        x: cursorPos.x + TELEKINESIS.radius + 100,
        y: cursorPos.y,
      }),
      speed: 0,
    }
    state = { ...state, enemies: [nearEnemy, farEnemy], spawn: { ...state.spawn, queue: [] } }
    const before = state.enemies.map((e) => e.pos.x)
    state = updateGameState(state, 0.1, {
      clicks: [],
      selectedAbility: AbilityKind.telekinesis,
      isHolding: true,
      holdPos: cursorPos,
    })
    const nearAfter = state.enemies.find((e) => e.id === nearEnemy.id)!
    const farAfter = state.enemies.find((e) => e.id === farEnemy.id)!
    // Telekinesis pushes: the near enemy (east of cursor) moves further east.
    expect(nearAfter.pos.x).toBeGreaterThan(before[0])
    // Far enemy is outside the radius — untouched.
    expect(farAfter.pos.x).toBeCloseTo(before[1], 1)
  })

  it('drains power while held', () => {
    let state = makeTKState()
    const cursorPos = { x: state.ship.pos.x + 50, y: state.ship.pos.y }
    const powerBefore = state.power
    state = updateGameState(state, 0.1, {
      clicks: [],
      selectedAbility: AbilityKind.telekinesis,
      isHolding: true,
      holdPos: cursorPos,
    })
    expect(state.power).toBeLessThan(powerBefore)
  })

  it('sets telekinesisPos and telekinesisActive while held, clears them on release', () => {
    let state = makeTKState()
    const cursorPos = { x: state.ship.pos.x + 50, y: state.ship.pos.y }
    state = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.telekinesis,
      isHolding: true,
      holdPos: cursorPos,
    })
    expect(state.holdStates[AbilityKind.telekinesis]?.target).toEqual(cursorPos)
    expect(state.holdStates[AbilityKind.telekinesis]?.active).toBe(true)

    state = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.telekinesis,
      isHolding: false,
      holdPos: null,
    })
    expect(state.holdStates[AbilityKind.telekinesis]?.target).toBeNull()
    expect(state.holdStates[AbilityKind.telekinesis]?.active).toBe(false)
  })

  it('cannot start without the required amount of power (arm threshold)', () => {
    let state = makeTKState()
    state = { ...state, power: TELEKINESIS.powerPerSec * TELEKINESIS.armSeconds - 5 }
    const cursorPos = { x: state.ship.pos.x + 50, y: state.ship.pos.y }
    state = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.telekinesis,
      isHolding: true,
      holdPos: cursorPos,
    })
    expect(state.holdStates[AbilityKind.telekinesis]?.active).toBe(false)
    expect(state.holdStates[AbilityKind.telekinesis]?.target).toBeNull()
  })
  it('can start with the required amount of power (arm threshold)', () => {
    let state = makeTKState()
    state = { ...state, power: TELEKINESIS.powerPerSec * TELEKINESIS.armSeconds + 5 }
    const cursorPos = { x: state.ship.pos.x + 50, y: state.ship.pos.y }
    state = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.telekinesis,
      isHolding: true,
      holdPos: cursorPos,
    })
    expect(state.holdStates[AbilityKind.telekinesis]?.active).toBe(true)
    expect(state.holdStates[AbilityKind.telekinesis]?.target).toEqual(cursorPos)
  })

  it('stops once power runs out', () => {
    let state = makeTKState()
    state = { ...state, power: TELEKINESIS.powerPerSec * TELEKINESIS.armSeconds * 2 } // double arm threshold
    const cursorPos = { x: state.ship.pos.x + 50, y: state.ship.pos.y }
    const totalDrainPerSecond = TELEKINESIS.powerPerSec - POWER_DEFAULTS.regenRate
    const secondsToDrain = state.power / totalDrainPerSecond
    const ticksToDrain = Math.ceil(secondsToDrain / 0.1) // MAX_DT is 0.1
    for (let i = 0; i < ticksToDrain - 1; i++) {
      state = updateGameState(state, 0.1, {
        clicks: [],
        selectedAbility: AbilityKind.telekinesis,
        isHolding: true,
        holdPos: cursorPos,
      })
    }
    expect(state.holdStates[AbilityKind.telekinesis]?.active).toBe(true)
    for (let i = 0; i < 1; i++) {
      state = updateGameState(state, 0.1, {
        clicks: [],
        selectedAbility: AbilityKind.telekinesis,
        isHolding: true,
        holdPos: cursorPos,
      })
    }
    expect(state.holdStates[AbilityKind.telekinesis]?.active).toBe(false)
  })
})

describe('Solar Flare ability', () => {
  function makeSFState() {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = applyUpgradeToState({ ...state, currency: 999 }, UpgradeId.unlockSolarFlare)
    return state
  }

  it('damages enemies inside the radius and not those outside', () => {
    let state = makeSFState()
    state = { ...state, power: 1000 }
    const target = { x: state.ship.pos.x + 300, y: state.ship.pos.y }
    const enemyInside = createEnemy(EnemyKind.drone, {
      // Close to the target — within aoeRadius (60)
      x: target.x + 20,
      y: target.y,
    })
    const enemyOutside = createEnemy(EnemyKind.drone, {
      x: target.x + 500,
      y: target.y,
    })
    state = { ...state, enemies: [enemyInside, enemyOutside], spawn: { ...state.spawn, queue: [] } }
    state = updateGameState(state, SOLAR_FLARE.drainInterval + 0.01, {
      clicks: [],
      selectedAbility: AbilityKind.solarFlare,
      isHolding: true,
      holdPos: target,
    })
    const insideAfter = state.enemies.find((e) => e.id === enemyInside.id)
    const outsideAfter = state.enemies.find((e) => e.id === enemyOutside.id)
    const insideDamaged = !insideAfter || insideAfter.hp < enemyInside.hp
    expect(insideDamaged).toBe(true)
    expect(outsideAfter?.hp).toBe(enemyOutside.hp)
  })

  it('drains power on each interval tick', () => {
    let state = makeSFState()
    state = { ...state, power: 1000 }
    const target = { x: state.ship.pos.x + 300, y: state.ship.pos.y }
    const powerBefore = state.power
    state = updateGameState(state, SOLAR_FLARE.drainInterval + 0.01, {
      clicks: [],
      selectedAbility: AbilityKind.solarFlare,
      isHolding: true,
      holdPos: target,
    })
    expect(state.power).toBeLessThan(powerBefore)
  })

  it('sets solarFlareTarget while held with enough power, clears it on release', () => {
    let state = makeSFState()
    state = { ...state, power: 1000 }
    const target = { x: state.ship.pos.x + 300, y: state.ship.pos.y }
    state = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.solarFlare,
      isHolding: true,
      holdPos: target,
    })
    expect(state.holdStates[AbilityKind.solarFlare]?.target).toEqual(target)
    expect(state.holdStates[AbilityKind.solarFlare]?.active).toBe(true)

    state = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.solarFlare,
      isHolding: false,
    })
    expect(state.holdStates[AbilityKind.solarFlare]?.target).toBeNull()
    expect(state.holdStates[AbilityKind.solarFlare]?.active).toBe(false)
  })

  it('cannot start firing without 1s of power (arm threshold)', () => {
    let state = makeSFState()
    // Arm cost = armSeconds * powerPerSec = 1 * 20 = 20. Set below.
    state = { ...state, power: 10 }
    const target = { x: state.ship.pos.x + 300, y: state.ship.pos.y }
    state = updateGameState(state, 0.016, {
      clicks: [],
      selectedAbility: AbilityKind.solarFlare,
      isHolding: true,
      holdPos: target,
    })
    expect(state.holdStates[AbilityKind.solarFlare]?.active).toBe(false)
    expect(state.holdStates[AbilityKind.solarFlare]?.target).toBeNull()
  })

  it('stops firing once power runs out', () => {
    let state = makeSFState()
    // Set totalWaveEnemies=0 so the wave-complete branch doesn't fire and
    // reset holdStates while we drain power.
    state = { ...state, power: 30, spawn: { ...state.spawn, total: 0, queue: [] } } // Just above arm threshold (20)
    const target = { x: state.ship.pos.x + 300, y: state.ship.pos.y }
    // dt is capped at MAX_DT (0.1). Loop long enough to drain past 0 even
    // after passive power regen.
    for (let i = 0; i < 200; i++) {
      state = updateGameState(state, 0.1, {
        clicks: [],
        selectedAbility: AbilityKind.solarFlare,
        isHolding: true,
        holdPos: target,
      })
    }
    expect(state.holdStates[AbilityKind.solarFlare]?.active).toBe(false)
  })
})

describe('Enemy melee damages allies', () => {
  it('a non-bomber enemy that touches an ally damages it, survives, and is knocked back', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    state = startNextWave(state)
    state = applyUpgradeToState({ ...state, currency: 999 }, UpgradeId.unlockHelper)
    const allyPos = { x: 100, y: 100 }
    state = { ...state, enemies: [], spawn: { ...state.spawn, queue: [], total: 0 } }
    state = updateGameState(state, 0.016, {
      clicks: [allyPos],
      selectedAbility: AbilityKind.helper,
    })
    expect(state.allies.length).toBe(1)
    const allyMaxHp = state.allies[0].maxHp
    const enemy = { ...createEnemy(EnemyKind.drone, { ...allyPos }), speed: 0 }
    state = {
      ...state,
      enemies: [enemy],
      allies: [{ ...state.allies[0], pos: { ...allyPos } }],
    }
    state = updateGameState(state, 0.016, { clicks: [], selectedAbility: null })
    const allyDamaged = state.allies.length === 0 || state.allies.some((a) => a.hp < allyMaxHp)
    expect(allyDamaged).toBe(true)
    // Drone survives the bump (bombers are the only kind that suicide on contact).
    expect(state.enemies.find((e) => e.id === enemy.id)).toBeDefined()
  })
})

describe('updateGameState — sector progression', () => {
  const noInput = { clicks: [], selectedAbility: null }
  const playing = () => startNextWave(startGame(createInitialState(), ShipKind.fighter))
  const mine = (pos: { x: number; y: number }) => ({
    id: 'h1',
    kind: HazardKind.mine,
    pos,
    radius: 26,
    damage: 35,
  })

  it('threads hazards through the normal return', () => {
    let state = playing()
    state = {
      ...state,
      hazards: [mine({ x: state.ship.pos.x + 9999, y: state.ship.pos.y })],
      enemies: [createEnemy(EnemyKind.drone, { x: 0, y: 0 })],
    }
    expect(updateGameState(state, 0.016, noInput).hazards).toHaveLength(1)
  })

  it('threads hazards through the wave-clear auto-advance', () => {
    let state = playing()
    const planted = mine({ x: state.ship.pos.x + 9999, y: state.ship.pos.y })
    state = {
      ...state,
      hazards: [planted],
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 1, spawned: 1, waveTimer: 0 },
    }
    const next = updateGameState(state, 0.016, noInput)
    // The clear flows into the next wave and carries the far-off mine through (the
    // next wave's field replenishment tops up around it, never drops it).
    expect(next.phase).toBe(GamePhase.playing)
    expect(next.hazards.some((h) => h.id === planted.id)).toBe(true)
  })

  it('hazards do not block wave completion (they are not enemies)', () => {
    let state = playing()
    const clearedWave = state.wave
    state = {
      ...state,
      hazards: [mine({ x: state.ship.pos.x, y: state.ship.pos.y })],
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 3, spawned: 3, waveTimer: 0 },
    }
    const next = updateGameState(state, 0.016, noInput)
    expect(next.wave).toBe(clearedWave + 1)
  })

  // Gates spawning so only the planted (stationary, un-killable) enemy exists.
  const withPlantedEnemy = (offset: Vec2) => {
    const planted = playing()
    const base = { ...planted, spawn: { ...planted.spawn, waveTimer: 100 } }
    const enemyPos = { x: base.ship.pos.x + offset.x, y: base.ship.pos.y + offset.y }
    return {
      ...base,
      enemies: [{ ...createEnemy(EnemyKind.drone, enemyPos), speed: 0, hp: 1e6, maxHp: 1e6 }],
    }
  }

  it('holds position near an enemy instead of moving on its own', () => {
    // The whole point of the move-order rework: no hunting, no fleeing, no
    // drifting. Without an order the ship goes nowhere the player didn't ask for.
    let state = withPlantedEnemy({ x: 0, y: -500 })
    const startPos = { ...state.ship.pos }
    for (let i = 0; i < 20; i++) state = updateGameState(state, 0.1, noInput)
    // Only the cosmetic idle sway, which is zero-mean and tiny.
    expect(Math.hypot(state.ship.pos.x - startPos.x, state.ship.pos.y - startPos.y)).toBeLessThan(
      IDLE_SWAY.amplitude
    )
    expect(state.ship.moveOrder).toBeNull()
  })

  it('flies a drawn course and stops at the end of it', () => {
    let state = withPlantedEnemy({ x: 0, y: -500 })
    const startPos = { ...state.ship.pos }
    const target = { x: startPos.x + 300, y: startPos.y }
    state = updateGameState(state, 0.016, { ...noInput, movePath: [{ ...startPos }, target] })
    expect(state.ship.moveOrder).not.toBeNull()
    for (let i = 0; i < 200 && state.ship.moveOrder !== null; i++) {
      state = updateGameState(state, 0.05, noInput)
    }
    expect(state.ship.moveOrder).toBeNull()
    expect(
      Math.hypot(state.ship.pos.x - target.x, state.ship.pos.y - target.y)
    ).toBeLessThanOrEqual(PATH.arriveRadius)
  })

  it('does not dodge a closing enemy while flying a drawn course', () => {
    // The invariant the design rests on: a course the player drew is never
    // overridden by the ship's own reflex.
    const chaser = { x: DODGE.baseTriggerRadius / 2, y: 0 }
    let state = withPlantedEnemy(chaser)
    const startPos = { ...state.ship.pos }
    state = {
      ...state,
      // Aimed at the ship so the closing check passes if it were ever consulted.
      enemies: [{ ...state.enemies[0], vel: { x: -200, y: 0 } }],
    }
    state = updateGameState(state, 0.016, {
      ...noInput,
      movePath: [{ ...startPos }, { x: startPos.x, y: startPos.y - 400 }],
    })
    for (let i = 0; i < 10; i++) state = updateGameState(state, 0.05, noInput)
    expect(state.ship.burstVel).toEqual({ x: 0, y: 0 })
    expect(state.ship.moveOrder).not.toBeNull()
  })

  it('banks dropped loot through the warp (flies in, none lost) after a sector clear', () => {
    let state = playing()
    state = {
      ...state,
      wave: WAVES_PER_LEVEL, // last wave of sector 1 → clearing it warps
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 1, spawned: 1, waveTimer: 0 },
      spaceMetal: 0,
      singularityShard: 0,
      collectibles: [
        {
          id: 'm',
          kind: CollectibleKind.spaceMetal,
          pos: { x: 0, y: 0 },
          vel: { x: 0, y: 0 },
          value: 2,
          elapsed: 0,
          lifetime: 12,
          homing: false,
        },
        {
          id: 's',
          kind: CollectibleKind.singularityShard,
          pos: { x: 0, y: 0 },
          vel: { x: 0, y: 0 },
          value: 1,
          elapsed: 0,
          lifetime: 12,
          homing: false,
        },
      ],
    }
    // Coast through the brief pre-warp beat into the warp cutscene.
    let next = updateGameState(state, 0.016, noInput)
    for (let i = 0; i < 200 && next.phase === GamePhase.playing; i++) {
      next = updateGameState(next, 0.016, noInput)
    }
    expect(next.phase).toBe(GamePhase.warping)
    // Loot rides in homing — not banked yet; it flies to the ship during the fly-in.
    expect(next.spaceMetal).toBe(0)
    expect(next.collectibles.every((c) => c.homing)).toBe(true)
    // Drive the cutscene to completion: the loot is vacuumed in (safety-swept if any
    // straggler remains), so nothing is lost to the warp.
    let landed = false
    for (let i = 0; i < 500 && !landed; i++) {
      const result = advanceWarp(next, 0.05)
      next = result.state
      landed = result.landed
    }
    expect(landed).toBe(true)
    expect(next.spaceMetal).toBe(2)
    expect(next.singularityShard).toBe(1)
    expect(next.collectibles).toEqual([])
  })

  it('warps into a fresh sector, then opens the shop, then starts the wave', () => {
    // Sit on the last wave of sector 1 with the field cleared.
    let state = playing()
    state = {
      ...state,
      wave: WAVES_PER_LEVEL,
      enemies: [],
      spawn: { ...state.spawn, queue: [], total: 1, spawned: 1, waveTimer: 0 },
    }
    // Coast under control first, then the warp begins.
    state = updateGameState(state, 0.016, noInput)
    for (let i = 0; i < 200 && state.phase === GamePhase.playing; i++) {
      state = updateGameState(state, 0.016, noInput)
    }
    expect(state.phase).toBe(GamePhase.warping) // warp after the coast
    expect(state.warpTimer).toBeGreaterThan(0)

    // Warp lands in the next sector and opens the shop — wave not spawned yet.
    const warped = completeWarp(state)
    expect(warped.phase).toBe(GamePhase.upgradeScreen)
    expect(warped.wave).toBe(WAVES_PER_LEVEL + 1)
    expect(warped.worldSize).toEqual(WORLD_SIZE)
    // Every sector drops the ship at the centre of the torus.
    expect(warped.ship.pos).toEqual({ x: WORLD_SIZE.x / 2, y: WORLD_SIZE.y / 2 })
    expect(warped.spawn.queue).toEqual([])

    // Leaving the shop spawns the wave in the sector already laid out.
    const live = finishUpgradeScreen(warped)
    expect(live.phase).toBe(GamePhase.playing)
    expect(live.wave).toBe(WAVES_PER_LEVEL + 1) // not advanced again
    expect(live.spawn.queue.length).toBeGreaterThan(0)
  })

  it('parks the ship facing its heading and resets the sector bar in the post-warp shop', () => {
    let state = startGame(createInitialState(), ShipKind.fighter)
    const heading = { x: -1, y: 0 } // travelling left as it entered the warp
    state = {
      ...state,
      wave: WAVES_PER_LEVEL,
      phase: GamePhase.warping,
      ship: { ...state.ship, lastHeading: { ...heading } },
      // Stale counters from the wave just cleared — these used to leak into the bar.
      spawn: { ...state.spawn, total: 8, spawned: 8 },
    }
    const shop = completeWarp(state)
    expect(shop.phase).toBe(GamePhase.upgradeScreen)
    // Faces the way it was going, not snapped to the upright forward axis.
    expect(shop.ship.lastHeading).toEqual(heading)
    // The bar reads the start of the new sector — stale counters would have shown a
    // whole wave already cleared.
    expect(
      sectorProgress({
        wave: shop.wave,
        spawnedInWave: shop.spawn.spawned,
        enemiesAlive: shop.enemies.length,
        totalWaveEnemies: shop.spawn.total,
      })
    ).toBe(0)
  })

  it('makes the same forward progress at 2x sub-steps as one full step', () => {
    const setup = () => {
      const p = playing()
      return { ...p, spawn: { ...p.spawn, waveTimer: 100 } }
    }
    const once = updateGameState(setup(), 0.1, noInput)
    let twice = setup()
    twice = updateGameState(twice, 0.05, noInput)
    twice = updateGameState(twice, 0.05, noInput)
    expect(twice.ship.pos.y).toBeCloseTo(once.ship.pos.y, 3)
  })
})

describe('nebula calamity — scheduler gate + no reward', () => {
  const input = { clicks: [], selectedAbility: null }
  // A live, single-enemy wave so updateGameState doesn't early-return (wave done).
  const liveWave = (over: Partial<ReturnType<typeof startGame>> = {}) => {
    const base = startNextWave(startGame(createInitialState(), ShipKind.fighter))
    const enemy = {
      ...createEnemy(EnemyKind.drone, { x: base.ship.pos.x + 800, y: base.ship.pos.y }),
      hp: 1000,
    }
    return {
      ...base,
      enemies: [enemy],
      spawn: { ...base.spawn, queue: [], spawned: base.spawn.total, waveTimer: 0 },
      ...over,
    }
  }

  it('erupts a calamity when the timer elapses on a non-boss wave, never on a boss wave', () => {
    const ready = liveWave({ calamityTimer: 0.001, activeEffects: [] })
    expect(updateGameState(ready, 0.1, input).activeEffects.length).toBeGreaterThan(0)

    let bossWave = 1
    while (!isBossWave(bossWave)) bossWave++
    const onBoss = { ...ready, wave: bossWave }
    expect(updateGameState(onBoss, 0.1, input).activeEffects).toHaveLength(0)
  })

  // Regression: the scheduler only checked isBossWave, so nebulas / shockwaves /
  // wandering black holes erupted mid-tutorial and buried the lesson. Calamity
  // effects expire, so check every frame — an end-state check can miss one.
  it('never erupts a calamity during the tutorial, even with the timer elapsed', () => {
    let state = { ...startTutorialRun(createInitialState()), calamityTimer: 0.001 }
    // Run well past every calamity interval — nothing may appear on any frame.
    for (let i = 0; i < 120; i++) {
      state = updateGameState(state, 0.25, input)
      expect(state.activeEffects).toHaveLength(0)
    }
  })

  it('isTutorial survives the frame loop and is cleared by a real startGame', () => {
    let state = startTutorialRun(createInitialState())
    for (let i = 0; i < 60; i++) state = updateGameState(state, 1 / 60, input)
    expect(state.isTutorial).toBe(true)
    expect(startGame(state, ShipKind.fighter).isTutorial).toBe(false)
  })

  it('a fog nebula grants no score, currency, or kills (calamities never pay)', () => {
    const grown = NEBULA.growDuration + 1
    const base = liveWave({ calamityTimer: 999 })
    const fog = {
      ...createNebula(NebulaVariant.fog, { ...base.ship.pos }, { x: 0, y: 0 }),
      elapsed: grown,
    }
    const state = { ...base, hazards: [], activeEffects: [fog] }
    const next = updateGameState(state, 0.1, input)
    expect(next.score).toBe(state.score)
    expect(next.currency).toBe(state.currency)
    expect(next.kills).toBe(state.kills)
    expect(next.enemies).toHaveLength(1) // the nebula harms nothing
  })

  it('a wormhole teleports an enemy that touches a mouth, granting nothing', () => {
    const base = liveWave({ calamityTimer: 999 })
    const mouthA = { ...base.enemies[0].pos }
    const mouthB = { x: mouthA.x + 600, y: mouthA.y }
    const wormhole = {
      ...createWormhole(mouthA, mouthB, { x: 0, y: 0 }),
      elapsed: WORMHOLE.growDuration + 1,
    }
    const next = updateGameState({ ...base, activeEffects: [wormhole] }, 0.1, input)
    const pos = next.enemies[0].pos
    // Jumped across the ~600px gap to the far mouth — far more than one frame of
    // movement, so this is the teleport, not drift.
    expect(toroidalDistance(pos, mouthA)).toBeGreaterThan(400)
    expect(toroidalDistance(pos, mouthB)).toBeLessThan(
      WORMHOLE.maxRadius + WORMHOLE.exitMargin + 30
    )
    expect(next.score).toBe(base.score)
    expect(next.kills).toBe(base.kills)
  })
})
