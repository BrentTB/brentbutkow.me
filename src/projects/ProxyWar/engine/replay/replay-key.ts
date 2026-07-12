// A replay is re-simulation, not a recording — the key is the whole match. Phase 2 adds the
// ascii-url style URL codec here.

import { ARENA_VERSION } from '../../data'

export type ReplayKey = {
  arenaVersion: string
  seed: number // uint32
  botA: string // house-bot ids; later: programs
  botB: string
}

/** Seeds are uint32 — normalize anything numeric into range (NaN/negatives/floats included). */
export function normalizeSeed(seed: number): number {
  return Number.isFinite(seed) ? seed >>> 0 : 0
}

export function makeReplayKey(seed: number, botA: string, botB: string): ReplayKey {
  return { arenaVersion: ARENA_VERSION, seed: normalizeSeed(seed), botA, botB }
}
