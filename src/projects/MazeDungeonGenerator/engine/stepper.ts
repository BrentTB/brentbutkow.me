/**
 * Every generator and solver is a generator function that yields once per visible change. The page pulls
 * as many steps per frame as the speed allows; a test can drain one to the end in a loop.
 */
export type StepGenerator = Generator<void, void, void>

/** Runs up to `limit` steps and returns how many actually happened: fewer than `limit` means it finished. */
export function advance(steps: StepGenerator, limit: number): number {
  let taken = 0
  while (taken < limit) {
    if (steps.next().done) break
    taken++
  }
  return taken
}

/** Runs to the end and returns the number of steps it took. */
export function drain(steps: StepGenerator): number {
  return advance(steps, Number.POSITIVE_INFINITY)
}
