import { isRecord } from '../utils/is-record'

/** Things a visitor can do on the site that earn a trophy. */
export const VisitorAchievement = {
  journeyBegins: 'journeyBegins',
  everyPage: 'everyPage',
  foundTheVoid: 'foundTheVoid',
  indecisive: 'indecisive',
  usedTerminal: 'usedTerminal',
  beatComputer: 'beatComputer',
  sentMessage: 'sentMessage',
  downloadedCv: 'downloadedCv',
  nightOwl: 'nightOwl',
  hidInImage: 'hidInImage',
  revealedSecret: 'revealedSecret',
  exportedAscii: 'exportedAscii',
  loadedPreset: 'loadedPreset',
  blewSomethingUp: 'blewSomethingUp',
  openedRecall: 'openedRecall',
  searchedCompany: 'searchedCompany',
  watchedGulagSort: 'watchedGulagSort',
  escapedMaliciousUx: 'escapedMaliciousUx',
  usedCheat: 'usedCheat',
  sawCornerHit: 'sawCornerHit',
  completionist: 'completionist',
} as const
export type VisitorAchievement = (typeof VisitorAchievement)[keyof typeof VisitorAchievement]

export const TOGGLES_TO_UNLOCK = 10

/** Local hours, start inclusive and end exclusive, that count as a late-night visit. */
export const NIGHT_OWL_HOURS = { from: 0, to: 4 } as const

export const isNightOwlHour = (hour: number): boolean =>
  hour >= NIGHT_OWL_HOURS.from && hour < NIGHT_OWL_HOURS.to

export const STORAGE_KEY = 'visitor-achievements'

/** Caps on stored lists, so a tampered or runaway entry can't grow without bound. */
export const MAX_VISITED = 64
export const MAX_PATH_LENGTH = 200

export type VisitorProgress = {
  unlocked: VisitorAchievement[]
  /** Unlocked but not yet shown as a toast (earned in Professional mode, or queued behind another). */
  unannounced: VisitorAchievement[]
  visited: string[]
  toggles: number
}

const EMPTY: VisitorProgress = { unlocked: [], unannounced: [], visited: [], toggles: 0 }

const ACHIEVEMENT_IDS = new Set<string>(Object.values(VisitorAchievement))

const isVisitorAchievement = (value: unknown): value is VisitorAchievement =>
  typeof value === 'string' && ACHIEVEMENT_IDS.has(value)

/** Router state that opens the Achievements page with this trophy already picked. */
export const trophyLinkState = (id: VisitorAchievement) => ({ trophy: id })

/** The trophy named in router state, if it's a real one. */
export const trophyFromLinkState = (state: unknown): VisitorAchievement | null =>
  isRecord(state) && isVisitorAchievement(state.trophy) ? state.trophy : null

const uniqueAchievements = (value: unknown): VisitorAchievement[] =>
  Array.isArray(value) ? [...new Set(value.filter(isVisitorAchievement))] : []

/** Parses stored progress, dropping anything unknown or malformed. */
export function parseProgress(raw: string | null): VisitorProgress {
  if (!raw) return EMPTY
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return EMPTY
  }
  if (!isRecord(json)) return EMPTY
  const unlocked = uniqueAchievements(json.unlocked)
  const visited = Array.isArray(json.visited)
    ? [
        ...new Set(
          json.visited.filter(
            (path): path is string => typeof path === 'string' && path.length <= MAX_PATH_LENGTH
          )
        ),
      ].slice(0, MAX_VISITED)
    : []
  const toggles =
    typeof json.toggles === 'number' && Number.isFinite(json.toggles)
      ? Math.min(Math.max(Math.floor(json.toggles), 0), TOGGLES_TO_UNLOCK)
      : 0
  return {
    unlocked,
    unannounced: uniqueAchievements(json.unannounced).filter((id) => unlocked.includes(id)),
    visited,
    toggles,
  }
}

let cached: { raw: string | null; progress: VisitorProgress } | null = null
const listeners = new Set<() => void>()

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/** Current progress. Returns the same object until it changes, as useSyncExternalStore needs. */
export function getProgress(): VisitorProgress {
  const raw = readRaw()
  if (!cached || cached.raw !== raw) cached = { raw, progress: parseProgress(raw) }
  return cached.progress
}

export const getServerProgress = (): VisitorProgress => EMPTY

/** Notifies on this tab's changes and, through the storage event, on other tabs' too. */
export function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener()
  }
  listeners.add(listener)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function save(progress: VisitorProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Storage full or blocked: progress lasts for this page view only.
  }
  cached = { raw: readRaw(), progress }
  listeners.forEach((listener) => listener())
}

/** Every trophy but the one for unlocking all the others. */
const EARNABLE = Object.values(VisitorAchievement).filter(
  (id) => id !== VisitorAchievement.completionist
)

function withUnlock(progress: VisitorProgress, id: VisitorAchievement): VisitorProgress {
  if (progress.unlocked.includes(id)) return progress
  const next = {
    ...progress,
    unlocked: [...progress.unlocked, id],
    unannounced: [...progress.unannounced, id],
  }
  const allEarned = EARNABLE.every((earnable) => next.unlocked.includes(earnable))
  return allEarned ? withUnlock(next, VisitorAchievement.completionist) : next
}

export function unlock(id: VisitorAchievement) {
  const progress = getProgress()
  const next = withUnlock(progress, id)
  if (next !== progress) save(next)
}

/** Records a page view, unlocking `everyPage` once every path in `required` has been seen. */
export function recordPageVisit(path: string, required: readonly string[]) {
  const progress = getProgress()
  if (!required.includes(path) || progress.visited.includes(path)) return
  let next: VisitorProgress = { ...progress, visited: [...progress.visited, path] }
  if (required.every((page) => next.visited.includes(page))) {
    next = withUnlock(next, VisitorAchievement.everyPage)
  }
  save(next)
}

/** Counts a flip of the Professional/Fun toggle. */
export function recordToggle() {
  const progress = getProgress()
  if (progress.unlocked.includes(VisitorAchievement.indecisive)) return
  const toggles = progress.toggles + 1
  let next: VisitorProgress = { ...progress, toggles }
  if (toggles >= TOGGLES_TO_UNLOCK) next = withUnlock(next, VisitorAchievement.indecisive)
  save(next)
}

/** Marks a toast as shown. */
export function markAnnounced(id: VisitorAchievement) {
  const progress = getProgress()
  if (!progress.unannounced.includes(id)) return
  save({ ...progress, unannounced: progress.unannounced.filter((pending) => pending !== id) })
}
