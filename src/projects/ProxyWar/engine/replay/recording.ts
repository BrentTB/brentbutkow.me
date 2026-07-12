// RecordedMatch = every tick's immutable state, retained — playback and scrubbing are array
// indexing. hashArenaState fingerprints a state for determinism/golden tests (stable key order,
// so structurally-equal states always hash equal).

import type { SanitizedIntents } from '../intents'
import type { ArenaState, MatchOutcome } from '../types'
import type { ReplayKey } from './replay-key'

export type RecordedMatch = {
  key: ReplayKey
  states: ArenaState[] // states[i] is the world after tick i (states[0] = initial)
  intents: SanitizedIntents[][] // intents[i] drove states[i] → states[i+1]; the debug panel reads these
  outcome: MatchOutcome
  winnerId: number | null
}

/** JSON with object keys sorted recursively — a canonical form for hashing. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'undefined'
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
  return `{${entries.join(',')}}`
}

/** FNV-1a 32-bit over the canonical JSON, as 8 hex chars. */
export function hashArenaState(state: ArenaState): string {
  const text = stableStringify(state)
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}
