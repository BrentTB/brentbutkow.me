// Inert target — the determinism baseline and combat-test dummy.

import type { HouseBot } from '../bot-controller'

export const sittingDuck: HouseBot = {
  id: 'sitting-duck',
  name: 'Sitting Duck',
  tagline: 'Does nothing. Aggressively.',
  create: () => ({
    init() {},
    think: () => ({}),
  }),
}
