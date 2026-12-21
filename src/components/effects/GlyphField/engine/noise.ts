// Smooth 2D value noise and a three-octave fBm over it. The fBm is what gives blob edges their
// coastline / contour-map raggedness. Integer hash only — no sin(), so it is identical everywhere.

const hash = (x: number, y: number): number => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

const valueNoise = (x: number, y: number): number => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** Fractal value noise in roughly [-1, 1]. */
export const fbm = (x: number, y: number): number =>
  (valueNoise(x, y) * 0.55 +
    valueNoise(x * 2.07, y * 2.07) * 0.3 +
    valueNoise(x * 4.3, y * 4.3) * 0.15) *
    2 -
  1
