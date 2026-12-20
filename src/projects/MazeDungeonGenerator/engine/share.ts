import {
  DungeonAlgorithm,
  GridSize,
  MazeAlgorithm,
  MazeView,
  Mode,
  isDungeonAlgorithm,
  isGridSize,
  isMazeAlgorithm,
  isMazeView,
  isMode,
} from '../maze-dungeon.types'
import { DEFAULTS, SEED_MAX_CHARS, SHARE_KEYS } from '../data'

/**
 * Everything that decides what is on screen. Both algorithm choices are kept whichever mode is showing, so
 * switching to dungeons and back finds the maze you left.
 */
export type GeneratorParams = {
  mode: Mode
  algorithm: MazeAlgorithm
  dungeonAlgorithm: DungeonAlgorithm
  size: GridSize
  view: MazeView
  seed: number
}

/** A seed out of its base-36 form, or null for anything that is not a whole 32-bit number. */
function parseSeed(text: string | null): number | null {
  if (text === null || text.length === 0 || text.length > SEED_MAX_CHARS) return null
  if (!/^[0-9a-z]+$/.test(text)) return null
  const seed = parseInt(text, 36)
  return seed <= 0xffffffff ? seed : null
}

export function encodeParams(params: GeneratorParams): string {
  return new URLSearchParams({
    [SHARE_KEYS.mode]: params.mode,
    [SHARE_KEYS.algorithm]: params.algorithm,
    [SHARE_KEYS.dungeonAlgorithm]: params.dungeonAlgorithm,
    [SHARE_KEYS.size]: params.size,
    [SHARE_KEYS.view]: params.view,
    [SHARE_KEYS.seed]: params.seed.toString(36),
  }).toString()
}

/**
 * What a URL hash describes, or null when it has no usable seed (so the page rolls its own). Any other field
 * that is missing or unrecognised falls back to its default, so an old or hand-edited link still opens
 * something. A link from before dungeons existed has no mode, and opens as the maze it always was.
 */
export function decodeParams(hash: string): GeneratorParams | null {
  const query = new URLSearchParams(hash.replace(/^#/, ''))
  const seed = parseSeed(query.get(SHARE_KEYS.seed))
  if (seed === null) return null

  const mode = query.get(SHARE_KEYS.mode)
  const algorithm = query.get(SHARE_KEYS.algorithm)
  const dungeonAlgorithm = query.get(SHARE_KEYS.dungeonAlgorithm)
  const size = query.get(SHARE_KEYS.size)
  const view = query.get(SHARE_KEYS.view)
  return {
    mode: isMode(mode) ? mode : DEFAULTS.mode,
    algorithm: isMazeAlgorithm(algorithm) ? algorithm : DEFAULTS.algorithm,
    dungeonAlgorithm: isDungeonAlgorithm(dungeonAlgorithm)
      ? dungeonAlgorithm
      : DEFAULTS.dungeonAlgorithm,
    size: isGridSize(size) ? size : DEFAULTS.size,
    view: isMazeView(view) ? view : DEFAULTS.view,
    seed,
  }
}

/** A fresh random seed. Only for event handlers and effects: render must stay deterministic for hydration. */
export function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}
