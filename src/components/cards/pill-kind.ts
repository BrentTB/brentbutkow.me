/** What a DetailCard's pills list. Fun mode dresses skills up as loot and achievements as unlocks. */
export const PillKind = { skill: 'skill', achievement: 'achievement' } as const
export type PillKind = (typeof PillKind)[keyof typeof PillKind]
