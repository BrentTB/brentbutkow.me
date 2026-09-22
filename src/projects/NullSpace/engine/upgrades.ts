import { DODGE, PATH, WAVES_PER_LEVEL } from '../data'
import {
  ABILITY_DEFINITIONS,
  ABILITY_UPGRADE_DEFINITIONS,
  BASE_KIND_OF,
  ULTIMATE_DEFINITIONS,
  ULTIMATE_KIND_OF,
  WEAPON_UNLOCK_UPGRADE,
  applyTierSum,
} from './abilities'
import { HELPER_WEAPON_UNLOCK_UPGRADE, HELPER_WEAPON_UPGRADE_DEFINITIONS } from './weapons'
import { SHIP_VARIANTS } from './ship/ship-data'
import { AbilityKind, UpgradeCategory } from './types'
import type { UpgradeId } from './upgrade-ids'
import type { Ability, PlayerUpgrades, Ship, UpgradeDefinition } from './types'

export const SHIP_AND_POWER_UPGRADE_IDS = {
  shipMaxHp: 'shipMaxHp',
  shipShieldStrength: 'shipShieldStrength',
  shipSpeed: 'shipSpeed',
  pathSpeed: 'pathSpeed',
  orderCooldown: 'orderCooldown',
  pathEfficiency: 'pathEfficiency',
  heatSink: 'heatSink',
  dodgeRange: 'dodgeRange',
  powerRegen: 'powerRegen',
  lifeRegen: 'lifeRegen',
  stardustMultiplier: 'stardustMultiplier',
  spaceMetalChance: 'spaceMetalChance',
  powerPerKill: 'powerPerKill',
} as const

// Set of upgrade IDs that unlock a weapon (ability OR helper weapon). Used to
// filter unlock upgrades out of per-weapon upgrade lists so detail / max
// detection views only see modifier upgrades.
export const UNLOCK_UPGRADE_IDS: ReadonlySet<UpgradeId> = new Set([
  ...Object.values(WEAPON_UNLOCK_UPGRADE).filter((id): id is UpgradeId => id !== undefined),
  ...Object.values(HELPER_WEAPON_UNLOCK_UPGRADE).filter((id): id is UpgradeId => id !== undefined),
])

// Ship and power upgrades live here — they aren't per-ability so they don't
// belong in engine/abilities/. Per-ability upgrades are imported from there
// and merged into UPGRADE_DEFINITIONS below.
const shipAndPowerUpgrades: UpgradeDefinition[] = [
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.shipMaxHp,
    category: UpgradeCategory.ship,
    label: 'Hull Plating',
    description: 'Increase maximum ship HP',
    tiers: [
      { cost: 6, value: 25 },
      { cost: 24, value: 25 },
      { cost: 96, value: 50 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.shipShieldStrength,
    category: UpgradeCategory.ship,
    label: 'Shield Capacitor',
    description: 'Increase maximum shield capacity',
    tiers: [
      { cost: 6, value: 20 },
      { cost: 24, value: 20 },
      { cost: 88, value: 40 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.shipSpeed,
    category: UpgradeCategory.ship,
    label: 'Engine Boost',
    description: 'Increase ship movement speed',
    tiers: [
      { cost: 8, value: 15 },
      { cost: 32, value: 15 },
      { cost: 112, value: 25 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.pathSpeed,
    category: UpgradeCategory.ship,
    label: 'Thrusters',
    description: 'Fly the course you draw faster',
    tiers: [
      { cost: 8, value: 40 },
      { cost: 32, value: 50 },
      { cost: 112, value: 60 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.orderCooldown,
    category: UpgradeCategory.ship,
    label: 'Drive Cadence',
    description: 'Shorten the wait before you can redraw the course',
    tiers: [
      { cost: 8, value: 0.08 },
      { cost: 32, value: 0.08 },
      { cost: 112, value: 0.08 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.pathEfficiency,
    category: UpgradeCategory.ship,
    label: 'Drive Efficiency',
    description: 'Long courses build less engine heat',
    tiers: [
      { cost: 8, value: 0.00004 },
      { cost: 32, value: 0.00004 },
      { cost: 112, value: 0.00004 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.heatSink,
    category: UpgradeCategory.ship,
    label: 'Heat Sink',
    description: 'Vent engine heat faster, so you can fly farther before overheating',
    tiers: [
      { cost: 8, value: 0.06 },
      { cost: 32, value: 0.07 },
      { cost: 112, value: 0.08 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.dodgeRange,
    category: UpgradeCategory.ship,
    label: 'Evasion Thrusters',
    description: 'A ship holding position kicks clear of threats from farther out',
    tiers: [
      { cost: 8, value: 50 },
      { cost: 32, value: 60 },
      { cost: 112, value: 80 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.powerRegen,
    category: UpgradeCategory.powers,
    label: 'Power Regen',
    description: 'Increase passive power regeneration',
    tiers: [
      { cost: 8, value: 2 },
      { cost: 32, value: 4 },
      { cost: 120, value: 8 },
      { cost: 360, value: 16 },
      { cost: 1080, value: 32 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.lifeRegen,
    category: UpgradeCategory.powers,
    label: 'Life Regen',
    description: 'Slowly regenerate ship HP over time (none by default)',
    tiers: [
      { cost: 12, value: 1 },
      { cost: 48, value: 1 },
      { cost: 160, value: 2 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.stardustMultiplier,
    category: UpgradeCategory.powers,
    label: 'Stardust Yield',
    description: 'Multiplies the Stardust earned from every kill',
    tiers: [
      { cost: 20, value: 0.25 },
      { cost: 80, value: 0.25 },
      { cost: 240, value: 0.5 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.spaceMetalChance,
    category: UpgradeCategory.powers,
    label: 'Metal Detector',
    description: 'Increases the chance enemies drop Space Metal',
    tiers: [
      { cost: 20, value: 0.5 },
      { cost: 80, value: 0.5 },
      { cost: 240, value: 1 },
    ],
  },
  {
    id: SHIP_AND_POWER_UPGRADE_IDS.powerPerKill,
    category: UpgradeCategory.powers,
    label: 'Energy Siphon',
    description: 'Multiplies the power gained from each enemy kill',
    tiers: [
      { cost: 20, value: 0.25 },
      { cost: 80, value: 0.25 },
      { cost: 240, value: 0.5 },
    ],
  },
]

// Ship upgrades grouped under the Drive drill-down in the shop. The rest of
// the ship-category upgrades stay at the top level.
export const DRIVE_UPGRADE_IDS: readonly UpgradeId[] = [
  SHIP_AND_POWER_UPGRADE_IDS.pathSpeed,
  SHIP_AND_POWER_UPGRADE_IDS.orderCooldown,
  SHIP_AND_POWER_UPGRADE_IDS.pathEfficiency,
  SHIP_AND_POWER_UPGRADE_IDS.heatSink,
  SHIP_AND_POWER_UPGRADE_IDS.dodgeRange,
]

export const UPGRADE_DEFINITIONS: Record<UpgradeId, UpgradeDefinition> = Object.fromEntries(
  [
    ...ABILITY_UPGRADE_DEFINITIONS,
    ...HELPER_WEAPON_UPGRADE_DEFINITIONS,
    ...shipAndPowerUpgrades,
  ].map((d) => [d.id, d])
) as Record<UpgradeId, UpgradeDefinition>

// Modifier upgrades shown on a weapon's shop detail page. For an ultimate, this
// also folds in its BASE ability's modifiers — the ultimate inherits them
// (e.g. Comet Shower's per-meteor damage tracks Meteorite's Damage upgrade), so
// they stay buyable after the base is replaced in the hotbar.
export function getWeaponModifierUpgrades(weapon: AbilityKind): UpgradeDefinition[] {
  const baseKind = BASE_KIND_OF[weapon]
  return Object.values(UPGRADE_DEFINITIONS).filter(
    (def) =>
      def.category === UpgradeCategory.weapons &&
      (def.weapon === weapon || def.weapon === baseKind) &&
      !UNLOCK_UPGRADE_IDS.has(def.id)
  )
}

// The helper-weapon unlocks shown on the Helper line's detail page — the base
// Helper or its Helper Factory ultimate (which inherits them). Buying one arms
// ~1/4 of summoned allies with that weapon (see rollAllyWeapon). They keep the
// loadout category (no shop tab renders it) and surface only here.
export function getAllyWeaponUnlocks(weapon: AbilityKind): UpgradeDefinition[] {
  const isHelperLine = weapon === AbilityKind.helper || BASE_KIND_OF[weapon] === AbilityKind.helper
  if (!isHelperLine) return []
  return Object.values(UPGRADE_DEFINITIONS).filter(
    (def) => def.category === UpgradeCategory.loadout && UNLOCK_UPGRADE_IDS.has(def.id)
  )
}

// --- Ability slots (cap) + Salvage (respec) ---

// Max ability *lines* a player can hold at once — Meteorite plus this-many-minus-one
// others. A base+ultimate pair shares one slot (an ultimate isn't a separate line).
export const BASE_ABILITY_CAP = 4

// A function (not a bare const) so a future "+1 slot" upgrade can fold in here —
// it'll take `upgrades` then — without a stored GameState field or touching callers' shape.
export function getAbilityCap(): number {
  return BASE_ABILITY_CAP
}

// Slots in use = unlocked BASE ability rows (ultimates ride their base's slot).
export function countAbilitySlots(abilities: Ability[]): number {
  return abilities.filter((a) => a.unlocked && BASE_KIND_OF[a.kind] === undefined).length
}

// Every upgrade id on a base ability's line: its unlock (absent for the starter),
// its modifiers AND its ultimate's modifiers (getWeaponModifierUpgrades on the
// ultimate kind folds the base's in), plus the Helper line's ally-weapon unlocks.
// Salvage resets + refunds exactly this set.
export function getAbilityLineUpgradeIds(kind: AbilityKind): UpgradeId[] {
  const ids = new Set<UpgradeId>()
  const unlock = WEAPON_UNLOCK_UPGRADE[kind]
  if (unlock) ids.add(unlock)
  const modWeapon = ULTIMATE_KIND_OF[kind] ?? kind
  for (const def of getWeaponModifierUpgrades(modWeapon)) ids.add(def.id)
  for (const def of getAllyWeaponUnlocks(kind)) ids.add(def.id)
  return [...ids]
}

// Total Stardust sunk into the given upgrades (sum of every purchased tier's cost).
function sumStardustSpent(upgrades: PlayerUpgrades, ids: UpgradeId[]): number {
  let total = 0
  for (const id of ids) {
    const def = UPGRADE_DEFINITIONS[id]
    const tier = upgrades[id].currentTier
    for (let i = 0; i < tier; i++) total += def.tiers[i].cost
  }
  return total
}

// A copy of `upgrades` with the given ids reset to tier 0.
export function resetUpgradeTiers(upgrades: PlayerUpgrades, ids: UpgradeId[]): PlayerUpgrades {
  const next = { ...upgrades }
  for (const id of ids) next[id] = { currentTier: 0 }
  return next
}

export type SalvageRefund = {
  stardust: number
  spaceMetal: number
  singularityShard: number
  // False when the line has nothing spent and no ultimate — nothing to reclaim.
  reclaimable: boolean
}

// What salvaging `baseKind` returns: 50% of the Stardust spent on the line (plus
// the ultimate's Stardust), and 100% of the ultimate's Space Metal + Shards (the
// premium boss currencies shouldn't punish a respec). Shared by the engine action
// and the shop's Salvage button so the preview can't drift from the payout.
export function getSalvageRefund(
  upgrades: PlayerUpgrades,
  ultimatesOwned: AbilityKind[],
  baseKind: AbilityKind
): SalvageRefund {
  const ids = getAbilityLineUpgradeIds(baseKind)
  const ultimateKind = ULTIMATE_KIND_OF[baseKind]
  const hadUltimate = ultimateKind !== undefined && ultimatesOwned.includes(ultimateKind)
  const ult = hadUltimate ? ULTIMATE_DEFINITIONS[baseKind] : undefined
  return {
    stardust: Math.floor(0.5 * (sumStardustSpent(upgrades, ids) + (ult?.cost.stardust ?? 0))),
    spaceMetal: ult?.cost.spaceMetal ?? 0,
    // The Nth ultimate cost N shards; refund the marginal cost (= current owned count).
    singularityShard: hadUltimate ? ultimatesOwned.length : 0,
    reclaimable: hadUltimate || ids.some((id) => upgrades[id].currentTier > 0),
  }
}

// True when there's nothing left to buy for `weapon`. A base ability that still
// offers an unpurchased ultimate is never "maxed" — the shop list only shows the
// base while its ultimate is unowned, so there's always the ultimate to buy. For
// everything else, every modifier (an ultimate also folds in its inherited base
// modifiers) must be at max tier.
export function isWeaponFullyMaxed(weapon: AbilityKind, upgrades: PlayerUpgrades): boolean {
  if (ULTIMATE_DEFINITIONS[weapon]) return false
  return allModifiersAtMaxTier(getWeaponModifierUpgrades(weapon), upgrades)
}

// True when every modifier in the set sits at its top tier. An empty set is
// "not maxed" — a freshly-unlocked weapon has nothing to buy yet but isn't done.
function allModifiersAtMaxTier(modifiers: UpgradeDefinition[], upgrades: PlayerUpgrades): boolean {
  if (modifiers.length === 0) return false
  return modifiers.every((def) => upgrades[def.id].currentTier >= def.tiers.length)
}

export const UPGRADE_CATEGORY_LABELS: Record<UpgradeCategory, string> = {
  [UpgradeCategory.weapons]: 'Weapons',
  [UpgradeCategory.ship]: 'Ship',
  [UpgradeCategory.powers]: 'Powers',
  // Type-fill only: the loadout category has no shop tab (CATEGORY_ORDER omits
  // it), so this label never renders.
  [UpgradeCategory.loadout]: 'Allies',
}

export function createInitialUpgrades(): PlayerUpgrades {
  const upgrades = {} as PlayerUpgrades
  for (const id of Object.keys(UPGRADE_DEFINITIONS) as UpgradeId[]) {
    upgrades[id] = { currentTier: 0 }
  }
  return upgrades
}

export function canPurchaseUpgrade(
  upgrades: PlayerUpgrades,
  upgradeId: UpgradeId,
  currency: number
): boolean {
  const def = UPGRADE_DEFINITIONS[upgradeId]
  const current = upgrades[upgradeId].currentTier
  if (current >= def.tiers.length) return false
  return currency >= def.tiers[current].cost
}

export function purchaseUpgrade(
  upgrades: PlayerUpgrades,
  upgradeId: UpgradeId
): { upgrades: PlayerUpgrades; currencySpent: number } {
  const def = UPGRADE_DEFINITIONS[upgradeId]
  const current = upgrades[upgradeId].currentTier
  const cost = def.tiers[current].cost

  return {
    upgrades: {
      ...upgrades,
      [upgradeId]: { currentTier: current + 1 },
    },
    currencySpent: cost,
  }
}

export function applyUpgradesToAbilities(
  abilities: Ability[],
  upgrades: PlayerUpgrades
): Ability[] {
  const existingMax = abilities.reduce(
    (max, a) => (a.unlockedAt !== null && a.unlockedAt > max ? a.unlockedAt : max),
    -1
  )
  let nextIndex = existingMax + 1
  return abilities.map((ability) => {
    const def = ABILITY_DEFINITIONS[ability.kind]
    const patch = def.applyUpgrades?.(ability, upgrades) ?? {}
    const merged = { ...ability, ...patch }
    if (merged.unlocked && merged.unlockedAt === null) {
      merged.unlockedAt = nextIndex++
    }
    return merged
  })
}

// Syncs ownership of ultimates onto the runtime ability rows: an owned
// ultimate becomes unlocked and inherits its base's hotbar slot (so it takes
// the base's hotkey); an unowned ultimate stays locked. Run after
// applyUpgradesToAbilities, whenever abilities or ownership change.
export function syncUltimateAbilities(
  abilities: Ability[],
  ultimatesOwned: AbilityKind[]
): Ability[] {
  const owned = new Set(ultimatesOwned)
  return abilities.map((ability) => {
    const baseKind = BASE_KIND_OF[ability.kind]
    if (baseKind === undefined) return ability // not an ultimate row
    if (owned.has(ability.kind)) {
      const baseRow = abilities.find((b) => b.kind === baseKind)
      return { ...ability, unlocked: true, unlockedAt: baseRow?.unlockedAt ?? ability.unlockedAt }
    }
    return ability.unlocked || ability.unlockedAt !== null
      ? { ...ability, unlocked: false, unlockedAt: null }
      : ability
  })
}

export function applyUpgradesToShip(ship: Ship, upgrades: PlayerUpgrades): Ship {
  const base = SHIP_VARIANTS[ship.kind].stats
  const maxHp = applyTierSum(
    base.maxHp,
    upgrades,
    UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.shipMaxHp]
  )
  const maxShield = applyTierSum(
    base.maxShield,
    upgrades,
    UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.shipShieldStrength]
  )
  const speed = applyTierSum(
    base.speed,
    upgrades,
    UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.shipSpeed]
  )

  // Drive: Thrusters add follow speed on top of the ship's own pace (so a
  // dreadnought still lumbers), Cadence trims the redraw cooldown, Efficiency
  // trims heat per unit travelled, Heat Sink adds cooling, and Evasion widens
  // the dodge trigger. All but Thrusters are floored/capped so upgrades can't
  // overshoot into degenerate values. (`-1` sign = the upgrade subtracts.)
  //
  // Built on the UPGRADED `speed`, not the variant base: Engine Boost is sold as
  // "increase ship movement speed", and following a course is now the only way
  // the ship moves, so it has to actually move the needle there.
  const pathSpeed = applyTierSum(
    speed * PATH.speedMult,
    upgrades,
    UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.pathSpeed]
  )
  const orderCooldown = Math.max(
    PATH.minCooldown,
    applyTierSum(
      PATH.baseCooldown,
      upgrades,
      UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.orderCooldown],
      -1
    )
  )
  const heatPerUnit = Math.max(
    PATH.minHeatPerUnit,
    applyTierSum(
      PATH.baseHeatPerUnit,
      upgrades,
      UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.pathEfficiency],
      -1
    )
  )
  const heatCoolRate = Math.min(
    PATH.maxCoolRate,
    applyTierSum(
      PATH.baseCoolRate,
      upgrades,
      UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.heatSink]
    )
  )
  const dodgeRadius = Math.min(
    DODGE.maxTriggerRadius,
    applyTierSum(
      DODGE.baseTriggerRadius,
      upgrades,
      UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.dodgeRange]
    )
  )

  const hpRegen = applyTierSum(
    0,
    upgrades,
    UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.lifeRegen]
  )

  const hpGain = maxHp - ship.maxHp
  const shieldGain = maxShield - ship.maxShield
  return {
    ...ship,
    maxHp,
    hp: Math.min(ship.hp + Math.max(0, hpGain), maxHp),
    maxShield,
    shield: Math.min(ship.shield + Math.max(0, shieldGain), maxShield),
    hpRegen,
    speed,
    pathSpeed,
    orderCooldown,
    heatPerUnit,
    heatCoolRate,
    dodgeRadius,
  }
}

export function applyUpgradesToPowerRegen(baseRegen: number, upgrades: PlayerUpgrades): number {
  return applyTierSum(
    baseRegen,
    upgrades,
    UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.powerRegen]
  )
}

// Multiplier (≥1) applied to Stardust earned from kills. 1 with no upgrade.
export function getStardustMultiplier(upgrades: PlayerUpgrades): number {
  return applyTierSum(
    1,
    upgrades,
    UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.stardustMultiplier]
  )
}

// Multiplier (≥1) applied to enemy Space Metal drop chances. 1 with no upgrade.
export function getSpaceMetalDropMultiplier(upgrades: PlayerUpgrades): number {
  return applyTierSum(1, upgrades, UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.spaceMetalChance])
}

// Multiplier (≥1) applied to the power a kill drops (power orb value). 1 with no upgrade.
export function getPowerOrbMultiplier(upgrades: PlayerUpgrades): number {
  return applyTierSum(1, upgrades, UPGRADE_DEFINITIONS[SHIP_AND_POWER_UPGRADE_IDS.powerPerKill])
}

export function getLevel(wave: number): number {
  if (wave <= 0) return 0
  return Math.ceil(wave / WAVES_PER_LEVEL)
}

export function isUpgradeWave(wave: number): boolean {
  return wave > 0 && wave % WAVES_PER_LEVEL === 0
}
