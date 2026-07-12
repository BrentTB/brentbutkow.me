// Deterministic PRNG built on splitmix32 — integer ops only (imul/xor/shift), so sequences are
// bit-identical across browsers. Instance-based, never a singleton: the world stream's state lives
// inside ArenaState, and each bot gets a private derived stream, so no draw anywhere can shift
// another consumer's sequence.

/** One splitmix32 step: returns the next state and the [0,1) value it produces. */
function splitmix32Step(state: number): { state: number; value: number } {
  const next = (state + 0x9e3779b9) | 0
  let z = next
  z ^= z >>> 16
  z = Math.imul(z, 0x21f0aaad)
  z ^= z >>> 15
  z = Math.imul(z, 0x735a2d97)
  z ^= z >>> 15
  return { state: next, value: (z >>> 0) / 0x100000000 }
}

/** Stateful [0,1) stream — the shape bots receive as `rand` in BotInitInfo. */
export function splitmix32(seed: number): () => number {
  let state = seed | 0
  return () => {
    const step = splitmix32Step(state)
    state = step.state
    return step.value
  }
}

/**
 * Mixes a match seed with a consumer index into an independent stream seed
 * (bot 0, bot 1, world), so one consumer's draws never shift another's.
 */
export function deriveSeed(seed: number, index: number): number {
  let z = (seed ^ Math.imul(index + 1, 0x9e3779b9)) | 0
  z ^= z >>> 16
  z = Math.imul(z, 0x21f0aaad)
  z ^= z >>> 15
  return z | 0
}

/** Serializable PRNG for world randomness — state snapshots into ArenaState as a plain number. */
export class SeededRandom {
  private state: number

  constructor(seed: number) {
    this.state = seed | 0
  }

  getState(): number {
    return this.state
  }

  setState(state: number): void {
    this.state = state | 0
  }

  /** Next float in [0, 1). */
  next(): number {
    const step = splitmix32Step(this.state)
    this.state = step.state
    return step.value
  }

  /** Random float in [min, max). */
  range(min: number, max: number): number {
    return this.next() * (max - min) + min
  }
}
