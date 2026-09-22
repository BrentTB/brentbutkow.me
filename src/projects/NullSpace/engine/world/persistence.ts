import type { Ship, Vec2 } from '../types'
import { GamePhase, type GameState } from '../types'
import { CALAMITY, PATH } from '../../data'
import type { ChangelogEntry } from '../../data'

const STORAGE_KEY = 'null-space-high-score'

export function loadHighScore(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return 0
    const parsed = Number(raw)
    if (!Number.isFinite(parsed) || parsed < 0) return 0
    return Math.floor(parsed)
  } catch {
    return 0
  }
}

export function saveHighScore(score: number): void {
  try {
    const current = loadHighScore()
    if (score > current) {
      localStorage.setItem(STORAGE_KEY, String(Math.floor(score)))
    }
  } catch {
    // localStorage unavailable
  }
}

// --- Leaderboard player name (prefilled on the game-over submit form) ---

const PLAYER_NAME_KEY = 'null-space-player-name'

export function loadPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name)
  } catch {
    // localStorage unavailable
  }
}

// --- Tutorial seen flag (gates the first-play auto-launch) ---

const TUTORIAL_SEEN_KEY = 'null-space-tutorial-seen'

export function loadTutorialSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === 'true'
  } catch {
    return false
  }
}

export function saveTutorialSeen(): void {
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, 'true')
  } catch {
    // localStorage unavailable
  }
}

// Architecture defaults to false to hide the noisy internal entries until the
// player opts in.
const CHANGELOG_FILTERS_KEY = 'null-space-changelog-filters'

export const ChangelogCategory = {
  breaking: 'breaking',
  features: 'features',
  balance: 'balance',
  fixes: 'fixes',
  ui: 'ui',
  architecture: 'architecture',
} as const
export type ChangelogCategory = (typeof ChangelogCategory)[keyof typeof ChangelogCategory]

export type ChangelogFilters = Record<ChangelogCategory, boolean>

export const DEFAULT_CHANGELOG_FILTERS: ChangelogFilters = {
  breaking: true,
  features: true,
  balance: true,
  fixes: true,
  ui: true,
  architecture: false,
}

// Display order + labels for changelog categories — single source of truth for
// the filter dropdown and the changelog render.
export const CHANGELOG_CATEGORIES: { key: ChangelogCategory; label: string }[] = [
  { key: ChangelogCategory.breaking, label: 'Breaking' },
  { key: ChangelogCategory.features, label: 'Features' },
  { key: ChangelogCategory.balance, label: 'Balance' },
  { key: ChangelogCategory.fixes, label: 'Fixes' },
  { key: ChangelogCategory.ui, label: 'User Interface' },
  { key: ChangelogCategory.architecture, label: 'Internal Architecture' },
]

type VisibleChangelogGroup = { key: ChangelogCategory; label: string; items: string[] }
export type VisibleChangelogEntry = {
  version: string
  date: string
  groups: VisibleChangelogGroup[]
}

// Projects the changelog through the active filters: keeps only categories that
// are enabled AND have items, and drops entries left with nothing. Returning []
// (all filters off) is what the UI uses to show its empty state — the inline
// version of this once returned null per entry, collapsing the panel.
export function getVisibleChangelogEntries(
  entries: ChangelogEntry[],
  filters: ChangelogFilters
): VisibleChangelogEntry[] {
  const result: VisibleChangelogEntry[] = []
  for (const entry of entries) {
    const groups: VisibleChangelogGroup[] = []
    for (const { key, label } of CHANGELOG_CATEGORIES) {
      const items = entry.changes[key]
      if (filters[key] && items && items.length > 0) {
        groups.push({ key, label, items })
      }
    }
    if (groups.length > 0) {
      result.push({ version: entry.version, date: entry.date, groups })
    }
  }
  return result
}

function isChangelogFilters(value: unknown): value is ChangelogFilters {
  if (!value || typeof value !== 'object') return false
  const obj = value as Record<string, unknown>
  return Object.values(ChangelogCategory).every((key) => typeof obj[key] === 'boolean')
}

export function loadChangelogFilters(): ChangelogFilters {
  try {
    const raw = localStorage.getItem(CHANGELOG_FILTERS_KEY)
    if (raw === null) return { ...DEFAULT_CHANGELOG_FILTERS }
    const parsed: unknown = JSON.parse(raw)
    if (!isChangelogFilters(parsed)) return { ...DEFAULT_CHANGELOG_FILTERS }
    // Rebuild from known categories so a renamed/removed key in an old blob is dropped.
    const result = { ...DEFAULT_CHANGELOG_FILTERS }
    for (const key of Object.values(ChangelogCategory)) {
      result[key] = parsed[key]
    }
    return result
  } catch {
    return { ...DEFAULT_CHANGELOG_FILTERS }
  }
}

export function saveChangelogFilters(filters: ChangelogFilters): void {
  try {
    localStorage.setItem(CHANGELOG_FILTERS_KEY, JSON.stringify(filters))
  } catch {
    // localStorage unavailable
  }
}

// --- In-progress run save (auto-saved at each sector clear) ---

// A move order comes back as whatever JSON the blob happened to hold, and the
// follow loop reads its points every frame. Drop anything that isn't a finite
// list of coordinates, and cap it at the length the input layer can produce —
// a hand-edited save shouldn't be able to hand the ship a million waypoints or
// a NaN one it would chase forever. Falling back to null just parks the ship.
function sanitiseMoveOrder(value: unknown): Ship['moveOrder'] {
  if (typeof value !== 'object' || value === null) return null
  const order = value as { points?: unknown; index?: unknown }
  if (!Array.isArray(order.points) || order.points.length === 0) return null
  if (order.points.length > PATH.maxPoints) return null
  if (typeof order.index !== 'number' || !Number.isInteger(order.index) || order.index < 0) {
    return null
  }
  const points: Vec2[] = []
  for (const p of order.points) {
    if (typeof p !== 'object' || p === null) return null
    const { x, y } = p as { x?: unknown; y?: unknown }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    points.push({ x: x as number, y: y as number })
  }
  // An index past the end would make followPath clear the order on the next
  // frame anyway; treat it as no order at all.
  return order.index >= points.length ? null : { points, index: order.index }
}

const SAVE_KEY = 'null-space-save'
// Bump ONLY when a change makes old saves structurally incompatible. A normal
// release leaves this alone, so an in-progress run survives updates.
// v2: world became a torus (corridor/world dims + positions changed).
// v3: "You Are the Weapon" rework — ship guns removed, Carrier gone, plus a new
// waveElapsed field; old runs would be inconsistent, so they're discarded.
// v4: move-order rework — the slingshot is gone, so the ship's drive fields and
// three of its upgrade IDs changed name. A v3 save carries upgrade IDs that no
// longer exist, and there's no sane mapping, so those runs are discarded.
// Additions that only needed a default (kills, salvageOfferUsed, calamityTimer,
// asteroids, runDurationMs, the grouped `spawn` object) never bumped this —
// loadGame backfills them, so they don't break old saves.
const SAVE_VERSION = 4

export type SavedGame = {
  version: number
  state: GameState
  rngState: number
}

export function saveGame(state: GameState, rngState: number): void {
  try {
    const payload: SavedGame = { version: SAVE_VERSION, state, rngState }
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload))
  } catch {
    // localStorage unavailable / over quota — a missed save is non-fatal.
  }
}

// Loads a saved run, or null when there's nothing usable. Discards ONLY on a
// SAVE_VERSION mismatch (a deliberate breaking change) or a corrupt/foreign blob
// — a run-shaped save is kept across ordinary updates.
export function loadGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isSavedGame(parsed) || parsed.version !== SAVE_VERSION) return null
    // Backfill fields added after this save was written, so resuming an older
    // run doesn't start from `undefined` (which would become NaN once summed).
    const savedState = parsed.state as Omit<
      GameState,
      | 'kills'
      | 'salvageOfferUsed'
      | 'spawn'
      | 'calamityTimer'
      | 'asteroids'
      | 'warpDelay'
      | 'ship'
      | 'runDurationMs'
      | 'isTutorial'
    > & {
      kills?: number
      salvageOfferUsed?: boolean
      calamityTimer?: number
      asteroids?: GameState['asteroids']
      warpDelay?: number
      runDurationMs?: number
      isTutorial?: boolean
      spawn?: GameState['spawn']
      // Ship sub-fields added after a save was written are optional here too —
      // they're subtracted each frame, so undefined would go NaN.
      ship: Omit<Ship, 'wormContactCooldown' | 'damageIFrame'> & {
        wormContactCooldown?: number
        damageIFrame?: number
      }
      // Legacy flat spawn fields (pre-grouping saves) — migrated into `spawn`.
      waveTimer?: number
      spawnQueue?: GameState['spawn']['queue']
      spawnTimer?: number
      totalWaveEnemies?: number
      spawnedInWave?: number
      waveElapsed?: number
    }
    const spawn: GameState['spawn'] = savedState.spawn ?? {
      waveTimer: savedState.waveTimer ?? 0,
      queue: savedState.spawnQueue ?? [],
      timer: savedState.spawnTimer ?? 0,
      total: savedState.totalWaveEnemies ?? 0,
      spawned: savedState.spawnedInWave ?? 0,
      elapsed: savedState.waveElapsed ?? 0,
    }
    return {
      ...parsed,
      state: {
        ...savedState,
        // Coerce an unrecognised phase (a save written against an older phase set)
        // back to `playing`, so the run resumes rather than restoring into a phase no
        // overlay renders and no code advances.
        phase: isGamePhase(savedState.phase) ? savedState.phase : GamePhase.playing,
        kills: savedState.kills ?? 0,
        salvageOfferUsed: savedState.salvageOfferUsed ?? false,
        calamityTimer: savedState.calamityTimer ?? CALAMITY.shockwaveIntervalMin,
        asteroids: savedState.asteroids ?? [],
        warpDelay: savedState.warpDelay ?? 0,
        runDurationMs: savedState.runDurationMs ?? 0,
        // Saves only happen in real runs (auto-save fires at sector clears, which
        // the tutorial never reaches) — an old save is never a tutorial.
        isTutorial: savedState.isTutorial ?? false,
        ship: {
          ...savedState.ship,
          wormContactCooldown: savedState.ship.wormContactCooldown ?? 0,
          damageIFrame: savedState.ship.damageIFrame ?? 0,
          moveOrder: sanitiseMoveOrder(savedState.ship.moveOrder),
        },
        spawn,
      },
    }
  } catch {
    return null
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch {
    // localStorage unavailable
  }
}

function isGamePhase(value: unknown): value is GamePhase {
  return typeof value === 'string' && (Object.values(GamePhase) as string[]).includes(value)
}

function isSavedGame(value: unknown): value is SavedGame {
  if (!value || typeof value !== 'object') return false
  const obj = value as Record<string, unknown>
  if (typeof obj.version !== 'number' || typeof obj.rngState !== 'number') return false
  const state = obj.state as Record<string, unknown> | null
  // Light structural sanity check — enough to reject a corrupt/foreign blob
  // without coupling to every field.
  return (
    !!state &&
    typeof state === 'object' &&
    typeof state.phase === 'string' &&
    typeof state.ship === 'object' &&
    Array.isArray(state.enemies)
  )
}
