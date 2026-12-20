/**
 * The bookkeeping behind a game search's table of positions it has already scored.
 *
 * Alpha-beta returns a bound, not always a value: a node that cut off only proves its score is at least
 * that much, and one where nothing beat the incoming alpha only proves it is at most that much. Storing
 * either as the truth lets a later visit under a different window read back a score the search never
 * established.
 */
export const Bound = {
  exact: 'exact',
  atLeast: 'atLeast',
  atMost: 'atMost',
} as const
export type Bound = (typeof Bound)[keyof typeof Bound]

/** What a node's result proves, given the window `(alpha, beta)` it was searched with. */
export function boundFor(score: number, alpha: number, beta: number): Bound {
  if (score >= beta) return Bound.atLeast
  if (score <= alpha) return Bound.atMost
  return Bound.exact
}

/** Whether a stored score settles the question inside the window `(alpha, beta)` being asked about. */
export function answers(
  entry: { score: number; bound: Bound },
  alpha: number,
  beta: number
): boolean {
  if (entry.bound === Bound.exact) return true
  if (entry.bound === Bound.atLeast) return entry.score >= beta
  return entry.score <= alpha
}
