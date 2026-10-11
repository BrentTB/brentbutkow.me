import {
  MazeAlgorithm,
  MazeSize,
  MazeView,
  isMazeAlgorithm,
  isMazeSize,
  isMazeView,
} from '../maze-dungeon.types'
import { DEFAULTS, SEED_MAX_CHARS, SHARE_KEYS } from '../data'

export type MazeParams = {
  algorithm: MazeAlgorithm
  size: MazeSize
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

export function encodeMazeParams(params: MazeParams): string {
  return new URLSearchParams({
    [SHARE_KEYS.algorithm]: params.algorithm,
    [SHARE_KEYS.size]: params.size,
    [SHARE_KEYS.view]: params.view,
    [SHARE_KEYS.seed]: params.seed.toString(36),
  }).toString()
}

/**
 * The maze a URL hash describes, or null when it has no usable seed (so the page rolls its own). Any other
 * field that is missing or unrecognised falls back to its default, so an old or hand-edited link still opens
 * something.
 */
export function decodeMazeParams(hash: string): MazeParams | null {
  const query = new URLSearchParams(hash.replace(/^#/, ''))
  const seed = parseSeed(query.get(SHARE_KEYS.seed))
  if (seed === null) return null

  const algorithm = query.get(SHARE_KEYS.algorithm)
  const size = query.get(SHARE_KEYS.size)
  const view = query.get(SHARE_KEYS.view)
  return {
    algorithm: isMazeAlgorithm(algorithm) ? algorithm : DEFAULTS.algorithm,
    size: isMazeSize(size) ? size : DEFAULTS.size,
    view: isMazeView(view) ? view : DEFAULTS.view,
    seed,
  }
}

/** A fresh random seed. Only for event handlers and effects: render must stay deterministic for hydration. */
export function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}
