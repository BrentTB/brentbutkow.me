// Hand-built states for unit-testing individual systems. Production code builds states only
// through createMatchState/updateArena — these shortcuts are for tests.

import { ARENA_RULES } from '../data'
import type { ArenaState, BotState } from './types'

export function makeBot(overrides: Partial<BotState> & { id: number }): BotState {
  return {
    x: ARENA_RULES.arenaWidth / 2,
    y: ARENA_RULES.arenaHeight / 2,
    heading: 0,
    gunHeading: 0,
    speed: 0,
    energy: ARENA_RULES.startEnergy,
    gunHeat: 0,
    alive: true,
    ramCooldown: 0,
    dashCooldown: 0,
    mineCooldown: 0,
    tookDamage: 0,
    dealtDamage: 0,
    hitWall: false,
    say: '',
    sayTicksLeft: 0,
    ...overrides,
  }
}

export function makeState(overrides: Partial<ArenaState> = {}): ArenaState {
  return {
    tick: 0,
    rngState: 1,
    bots: [makeBot({ id: 0, x: 100, y: 300 }), makeBot({ id: 1, x: 700, y: 300 })],
    bullets: [],
    nextBulletId: 0,
    mines: [],
    nextMineId: 0,
    suddenDeath: false,
    events: [],
    outcome: null,
    winnerId: null,
    ...overrides,
  }
}
