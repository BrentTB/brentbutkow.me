import type { ChangelogEntry } from '../NullSpace/data'

export const GAME_NAME = 'Proxy War'

const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.2.0',
    date: '2026-07-11',
    changes: {
      features: [
        'Six fighters now, built as a counter-wheel: Brawler, Orbiter, Juggernaut, Sapper, Longshot, and Matador.',
        'Mines: the Sapper seeds its retreat line, and chasers learn to read where it lingers.',
        'Dash: a burst of speed on a cooldown, for closing in, ramming harder, or juking a shot.',
      ],
      balance: [
        'Ramming now scales with closing speed and favours the faster bot, so charging is a real strategy instead of an accident.',
      ],
    },
  },
  {
    version: '0.1.0',
    date: '2026-07-11',
    changes: {
      features: [
        'First playable prototype: a deterministic 1v1 bot arena, three house bots, and a replay bench with scrubbing, seed tools, and a 25-seed batch runner.',
      ],
    },
  },
]

/** Bumped whenever sim behavior changes — golden replay tests force the discipline. */
export const ARENA_VERSION = CHANGELOG[0].version

// The whole balance surface in one table. Tuned empirically via the batch runner; bots read it
// through BotInitInfo.rules and never hardcode values. Angles are radians, canvas convention
// (0 = +x, clockwise-positive). Distances in world units, times in seconds unless named "Ticks".
export const ARENA_RULES = {
  arenaWidth: 800,
  arenaHeight: 600,
  tickRate: 60,
  matchTicks: 2700, // 45 s cap
  thinkInterval: 2, // bots think every 2nd tick (30 Hz); intents persist between thinks
  botRadius: 18,

  // Movement — tank model: heading + signed throttle, accel-limited.
  maxSpeed: 150,
  reverseSpeedFraction: 0.6,
  acceleration: 300,
  bodyTurnRate: Math.PI, // 180°/s
  gunTurnRate: Math.PI * 1.5, // 270°/s — independent turret

  // Energy = health = ammo. Every shot is a wager.
  startEnergy: 100,
  minFirePower: 0.5,
  maxFirePower: 3,
  bulletSpeedBase: 400, // bullet speed = base − perPower · power (heavy shots are slow)
  bulletSpeedPerPower: 60,
  bulletRadius: 3,
  damagePerPower: 3.5,
  onHitRegainPerPower: 1.5, // shooter's reward for landing the wager
  gunHeatBase: 0.3, // heat after a shot = base + heatPerPower · power; fire only at exactly 0
  gunHeatPerPower: 0.1,

  // Collisions.
  wallDamageMax: 4, // scaled by impact speed / maxSpeed
  // Ram = physics, not equipment: damage scales with closing speed and favours the attacker.
  // dmg = ramBaseDamage + ramSpeedDamage · clamp(closingSpeed / maxSpeed, 0, ramSpeedCap).
  // The faster bot (higher speed INTO the contact) deals full dmg and receives only the fraction.
  ramBaseDamage: 2, // guaranteed on any contact, even at a standstill
  ramSpeedDamage: 9, // added at ramSpeedCap × maxSpeed of closing speed
  ramSpeedCap: 1.5, // closing-speed multiple of maxSpeed at which ram damage saturates
  ramAttackerFraction: 0.4, // share of dealt damage the faster bot takes back
  ramCooldownTicks: 30, // min gap between ram damage applications per bot

  // Mines (Sapper loadout): territory, not energy — no on-hit regain for the owner.
  mineCost: 5, // energy to drop one
  mineArmTicks: 48, // 0.8 s inert-to-everyone arming delay after dropping
  mineTriggerRadius: 38, // proximity trigger against enemies only
  mineDamage: 5,
  mineKnockbackDist: 34, // world units the victim is shoved from the blast (speed zeroed)
  maxMines: 3, // armed + arming cap per bot; dropping at cap is a no-op (no cost)
  mineCooldownTicks: 20, // min gap between drops, so a held intent can't dump the whole cap

  // Dash (Brawler / Juggernaut / Matador loadout): a burst of speed along the heading.
  dashSpeed: 300, // 2× maxSpeed; decays back through the normal accel limit
  dashCost: 2,
  dashCooldownTicks: 180, // 3 s

  // Anti-camping: both bots decay at an accelerating rate once sudden death starts.
  suddenDeathStartSeconds: 40,
  suddenDeathDecayBase: 2, // energy/s at the moment sudden death starts
  suddenDeathDecayAccel: 3, // extra energy/s per second past the start
  drawEnergyMargin: 3, // timeout with |ΔE| ≤ margin → draw

  // Sensors + cosmetics.
  maxContacts: 3,
  maxSayLength: 32,
  sayDurationTicks: 90, // 1.5 s speech bubble
} as const

export type ArenaRules = typeof ARENA_RULES
