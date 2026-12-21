import { describe, expect, it } from 'vitest'
import { experience } from '../../pages/Experience/data'
import { LootTier, lootTierFor, lootTierLabel } from './loot-tiers'

describe('loot tiers', () => {
  it('gives an unlisted skill the common tier', () => {
    expect(lootTierFor('Some skill nobody listed')).toBe(LootTier.common)
  })

  it('looks listed skills up by their exact pill text', () => {
    expect(lootTierFor('TypeScript')).toBe(LootTier.legendary)
    expect(lootTierFor('Python')).toBe(LootTier.rare)
  })

  it('labels every tier with a capitalised name', () => {
    for (const tier of Object.values(LootTier)) {
      expect(lootTierLabel(tier)).toBe(tier[0].toUpperCase() + tier.slice(1))
    }
  })

  it('shapes the skills on the Experience page like a loot table: each tier rarer than the one below', () => {
    const skills = new Set(
      experience.flatMap((job) => [
        ...(job.skills ?? []),
        ...(job.experienceProjects ?? []).flatMap((project) => project.skills ?? []),
      ])
    )
    const count = (tier: LootTier) => [...skills].filter((s) => lootTierFor(s) === tier).length
    const ladder = [
      LootTier.common,
      LootTier.uncommon,
      LootTier.rare,
      LootTier.epic,
      LootTier.legendary,
    ]
    for (let i = 1; i < ladder.length; i++) {
      expect(count(ladder[i]), `${ladder[i]} vs ${ladder[i - 1]}`).toBeLessThan(
        count(ladder[i - 1])
      )
    }
  })
})
