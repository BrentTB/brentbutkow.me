// Fun mode dresses skill pills up as game loot. Tiers are hand-picked and shaped like a loot table:
// most skills are common (anything unlisted), and each tier up holds fewer.
export const LootTier = {
  common: 'common',
  uncommon: 'uncommon',
  rare: 'rare',
  epic: 'epic',
  legendary: 'legendary',
} as const
export type LootTier = (typeof LootTier)[keyof typeof LootTier]

const TIER_BY_SKILL: Record<string, LootTier> = {
  TypeScript: LootTier.legendary,
  React: LootTier.legendary,
  AWS: LootTier.epic,
  Terraform: LootTier.epic,
  WebGL: LootTier.epic,
  Supabase: LootTier.rare,
  Python: LootTier.rare,
  'Node.js': LootTier.rare,
  ECS: LootTier.rare,
  'AWS Lambda': LootTier.rare,
  'Data Engineering': LootTier.rare,
  'CI/CD': LootTier.uncommon,
  Security: LootTier.uncommon,
  IaC: LootTier.uncommon,
  JavaScript: LootTier.uncommon,
  'Microsoft Azure': LootTier.uncommon,
  DBT: LootTier.uncommon,
  Firebase: LootTier.uncommon,
  'Express.js': LootTier.uncommon,
}

export const lootTierFor = (skill: string): LootTier => TIER_BY_SKILL[skill] ?? LootTier.common

export const lootTierLabel = (tier: LootTier): string => tier[0].toUpperCase() + tier.slice(1)
