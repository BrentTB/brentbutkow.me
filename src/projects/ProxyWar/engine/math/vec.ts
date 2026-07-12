// Scalar vector helpers — plain-number in/out, no point objects, so hot paths allocate nothing.

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

export function dist(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1
  const dy = y2 - y1
  return Math.sqrt(dx * dx + dy * dy)
}
