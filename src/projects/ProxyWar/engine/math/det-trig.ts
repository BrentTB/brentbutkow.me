// Deterministic trig. Math.sin/cos/atan2 are implementation-approximated and can differ across
// browsers, which would break shared replays — these polynomial versions use only IEEE-exact ops
// (+ − × ÷ floor), so results are bit-identical everywhere. Accuracy ≲ 1e-6 rad: far tighter than
// the sim needs, verified against Math.* in det-trig.test.ts.

const TWO_PI = Math.PI * 2
const HALF_PI = Math.PI / 2

/** Wraps any angle into [-π, π). */
export function normalizeAngle(a: number): number {
  return a - Math.floor((a + Math.PI) / TWO_PI) * TWO_PI
}

// Taylor coefficients for sin on |r| ≤ π/2 — truncation error < 1e-9 at the interval edge.
const S3 = -1 / 6
const S5 = 1 / 120
const S7 = -1 / 5040
const S9 = 1 / 362880
const S11 = -1 / 39916800
const S13 = 1 / 6227020800

export function detSin(a: number): number {
  let r = normalizeAngle(a)
  // Fold into |r| ≤ π/2 via sin(π − r) = sin(r).
  if (r > HALF_PI) r = Math.PI - r
  else if (r < -HALF_PI) r = -Math.PI - r
  const r2 = r * r
  return r * (1 + r2 * (S3 + r2 * (S5 + r2 * (S7 + r2 * (S9 + r2 * (S11 + r2 * S13))))))
}

export function detCos(a: number): number {
  return detSin(a + HALF_PI)
}

// Minimax coefficients for atan on t ∈ [0, 1].
const A1 = 0.99997726
const A3 = -0.33262347
const A5 = 0.19354346
const A7 = -0.11643287
const A9 = 0.05265332
const A11 = -0.0117212

export function detAtan2(y: number, x: number): number {
  if (x === 0 && y === 0) return 0
  const ax = Math.abs(x)
  const ay = Math.abs(y)
  // Octant reduction: evaluate atan on [0, 1], then unfold.
  const t = ax >= ay ? ay / ax : ax / ay
  const t2 = t * t
  let r = t * (A1 + t2 * (A3 + t2 * (A5 + t2 * (A7 + t2 * (A9 + t2 * A11)))))
  if (ay > ax) r = HALF_PI - r
  if (x < 0) r = Math.PI - r
  return y < 0 ? -r : r
}
