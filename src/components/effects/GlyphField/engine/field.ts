import { AMBIENT_BLOB, BLOB_EDGE, CLICK_BLOB, CURSOR_GLOW, GRID } from './config'
import { fbm } from './noise'

export const BlobSource = { ambient: 'ambient', click: 'click' } as const
export type BlobSource = (typeof BlobSource)[keyof typeof BlobSource]

/** Uniform random in [0, 1). Injected so tests can pin it. */
export type Rng = () => number

interface Blob {
  x: number
  y: number
  bornAt: number
  speed: number
  source: BlobSource
  /** Per-blob offset into the noise field, so no two blobs share an outline. */
  noiseX: number
  noiseY: number
  /** When a capped-out click blob started fading early; null while it lives its full life. */
  evictedAt: number | null
}

/**
 * A screen-sized window onto an endless page-tall grid of glyphs, plus the light (wave), gold (heat)
 * and blobs playing over it. Field row `r` is page row `topRow + r`. Blob and cursor-trail y is page
 * y; x is viewport x, since the field only scrolls vertically.
 */
export interface Field {
  cols: number
  rows: number
  /** Page row shown in the field's first row. */
  topRow: number
  glyphs: string[]
  /** Resting brightness per cell. */
  base: Float32Array
  /** White light from blobs per cell, 0–1. */
  wave: Float32Array
  /** Gold cursor heat per cell, 0–1. */
  heat: Float32Array
  /** How much blob light and cursor glow each cell lets through, 0–1; lowered behind page text. */
  mask: Float32Array
  blobs: Blob[]
  time: number
  nextAmbientAt: number
  lastClickAt: number
  rng: Rng
}

const KATAKANA = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ'
export const GLYPHS: readonly string[] = [...(KATAKANA + '0123456789<>/{}[]=+*~$#:;')]

const randomGlyph = (rng: Rng): string => GLYPHS[Math.floor(rng() * GLYPHS.length)]

const ambientGap = (rng: Rng): number => AMBIENT_BLOB.everySeconds * (0.67 + rng() * 0.66)

/** Page row that holds page y `y` (px). */
export const rowAt = (y: number): number => Math.floor(y / GRID.cellHeight)

/** Gives cells `from`…`to` (exclusive) a fresh glyph and resting brightness, with no light or heat. */
const freshCells = (field: Field, from: number, to: number): void => {
  const { glyphs, base, wave, heat, rng } = field
  for (let i = from; i < to; i++) {
    glyphs[i] = randomGlyph(rng)
    base[i] = GRID.brightness * (0.6 + rng() * 0.8)
    wave[i] = 0
    heat[i] = 0
  }
}

/** Builds a field that covers a `width` × `height` px canvas whose first row is page row `topRow`. */
export function createField(width: number, height: number, rng: Rng, topRow = 0): Field {
  const cols = Math.max(1, Math.ceil(width / GRID.cellWidth))
  const rows = Math.max(1, Math.ceil(height / GRID.cellHeight))
  const count = cols * rows
  const field: Field = {
    cols,
    rows,
    topRow,
    glyphs: new Array<string>(count).fill(''),
    base: new Float32Array(count),
    wave: new Float32Array(count),
    heat: new Float32Array(count),
    mask: new Float32Array(count).fill(1),
    blobs: [],
    time: 0,
    // The first blob arrives soon, so the field shows it is alive.
    nextAmbientAt: 0.3,
    lastClickAt: -Infinity,
    rng,
  }
  freshCells(field, 0, count)
  return field
}

/**
 * Moves the field so its first row is page row `topRow`. Rows still on screen keep their glyphs,
 * brightness and heat, shifted by whole rows; rows scrolling in get fresh glyphs. `mask` is left
 * alone: `shieldText` rewrites all of it for the new scroll.
 */
export function scrollField(field: Field, topRow: number): void {
  const shift = topRow - field.topRow
  if (shift === 0) return
  field.topRow = topRow
  const { cols, rows, glyphs, base, wave, heat } = field
  const count = cols * rows
  const moved = Math.min(Math.abs(shift), rows) * cols
  if (shift > 0) {
    glyphs.copyWithin(0, moved)
    base.copyWithin(0, moved)
    wave.copyWithin(0, moved)
    heat.copyWithin(0, moved)
    freshCells(field, count - moved, count)
  } else {
    glyphs.copyWithin(moved, 0, count - moved)
    base.copyWithin(moved, 0, count - moved)
    wave.copyWithin(moved, 0, count - moved)
    heat.copyWithin(moved, 0, count - moved)
    freshCells(field, 0, moved)
  }
}

export function dropBlob(field: Field, x: number, y: number, source: BlobSource): void {
  const { rng } = field
  field.blobs.push({
    x,
    y,
    bornAt: field.time,
    speed: AMBIENT_BLOB.speed + (rng() - 0.5) * AMBIENT_BLOB.speedSpread,
    source,
    noiseX: rng() * 1000,
    noiseY: rng() * 1000,
    evictedAt: null,
  })
}

/**
 * Drops a click blob unless one was dropped within the cooldown. Past the on-screen cap, the oldest
 * click blob starts fading out early. Returns whether a blob was dropped.
 */
export function clickBlob(field: Field, x: number, y: number): boolean {
  if (field.time - field.lastClickAt < CLICK_BLOB.cooldownSeconds) return false
  field.lastClickAt = field.time
  const live = field.blobs.filter((b) => b.source === BlobSource.click && b.evictedAt === null)
  while (live.length >= CLICK_BLOB.maxOnScreen) {
    const oldest = live.shift()
    if (oldest) oldest.evictedAt = field.time
  }
  dropBlob(field, x, y, BlobSource.click)
  return true
}

const warmAt = (field: Field, x: number, y: number): void => {
  const { cols, rows, topRow, heat, glyphs, rng } = field
  const r = CURSOR_GLOW.radius
  const c0 = Math.max(0, Math.floor((x - r) / GRID.cellWidth))
  const c1 = Math.min(cols - 1, Math.floor((x + r) / GRID.cellWidth))
  const r0 = Math.max(0, rowAt(y - r) - topRow)
  const r1 = Math.min(rows - 1, rowAt(y + r) - topRow)
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      const dx = col * GRID.cellWidth + GRID.cellWidth / 2 - x
      const dy = (topRow + row) * GRID.cellHeight + GRID.cellHeight / 2 - y
      const f = 1 - Math.hypot(dx, dy) / r
      if (f <= 0) continue
      const i = row * cols + col
      if (f * f > heat[i]) heat[i] = f * f
      if (f > 0.55 && rng() < CURSOR_GLOW.stirChance) glyphs[i] = randomGlyph(rng)
    }
  }
}

/** Warms cells along the cursor's path (page y), so a fast move leaves an unbroken gold trail. */
export function warmTrail(field: Field, fromX: number, fromY: number, toX: number, toY: number) {
  const steps = Math.min(
    24,
    Math.max(1, Math.ceil(Math.hypot(toX - fromX, toY - fromY) / CURSOR_GLOW.stampSpacing))
  )
  for (let s = 1; s <= steps; s++) {
    warmAt(field, fromX + ((toX - fromX) * s) / steps, fromY + ((toY - fromY) * s) / steps)
  }
}

const lifeOf = (b: Blob): number =>
  b.source === BlobSource.click ? CLICK_BLOB.lifeSeconds : AMBIENT_BLOB.lifeSeconds

const isGone = (b: Blob, time: number): boolean =>
  time - b.bornAt >= lifeOf(b) ||
  (b.evictedAt !== null && time - b.evictedAt >= CLICK_BLOB.evictFadeSeconds)

/** Adds one blob's contour light into `field.wave`. */
const shineBlob = (field: Field, b: Blob): void => {
  const { cols, rows, topRow, wave, time } = field
  const isClick = b.source === BlobSource.click
  const age = time - b.bornAt
  const radius = age * b.speed
  const evictFade =
    b.evictedAt === null ? 1 : Math.max(0, 1 - (time - b.evictedAt) / CLICK_BLOB.evictFadeSeconds)
  const amp =
    (isClick ? CLICK_BLOB.brightness : AMBIENT_BLOB.brightness) * (1 - age / lifeOf(b)) * evictFade
  if (amp <= 0) return
  // Raggedness grows with size, so a new blob starts near-round and spreads into a coastline.
  const ragged =
    Math.min(BLOB_EDGE.raggedMax, BLOB_EDGE.raggedStart + radius * BLOB_EDGE.raggedGrowth) *
    (isClick ? CLICK_BLOB.raggedness : 1)
  const lines = isClick ? CLICK_BLOB.lines : AMBIENT_BLOB.lines
  const { lineGap, lineWidth, innerLineFade, bumpSize, ooze } = BLOB_EDGE
  const twoSigmaSq = 2 * lineWidth * lineWidth
  const outer = 3 * lineWidth
  const inner = (lines - 1) * lineGap + outer
  const drift = age * ooze
  // Only the cells the ragged band can reach; off-screen parts clamp to an empty range.
  const reach = radius + ragged + outer
  const r0 = Math.max(0, Math.floor((b.y - reach) / GRID.cellHeight) - topRow)
  const r1 = Math.min(rows - 1, Math.ceil((b.y + reach) / GRID.cellHeight) - topRow)
  const c0 = Math.max(0, Math.floor((b.x - reach) / GRID.cellWidth))
  const c1 = Math.min(cols - 1, Math.ceil((b.x + reach) / GRID.cellWidth))
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      const dx = col * GRID.cellWidth - b.x
      const dy = (topRow + row) * GRID.cellHeight - b.y
      const h = Math.hypot(dx, dy) - radius
      if (h > ragged + outer || h < -ragged - inner) continue
      const edge =
        h + ragged * fbm(dx / bumpSize + b.noiseX + drift, dy / bumpSize + b.noiseY - drift * 0.6)
      if (edge > outer || edge < -inner) continue
      let light = 0
      let weight = 1
      for (let l = 0; l < lines; l++, weight *= innerLineFade) {
        const e = edge + l * lineGap
        light += weight * Math.exp(-(e * e) / twoSigmaSq)
      }
      wave[row * cols + col] += amp * light
    }
  }
}

/**
 * Advances the field by `dt` seconds: cools the cursor trail, flickers glyphs, and moves the blobs.
 * New ambient blobs land inside the viewport, which starts `viewTop` px down the page.
 */
export function stepField(
  field: Field,
  dt: number,
  viewWidth: number,
  viewHeight: number,
  viewTop: number
): void {
  const { heat, wave, glyphs, rng } = field
  const count = glyphs.length
  field.time += dt

  const cool = Math.exp(-dt / CURSOR_GLOW.coolSeconds)
  for (let i = 0; i < count; i++) heat[i] *= cool

  const flicks = count * GRID.flickerPerSecond * dt
  const whole = Math.floor(flicks) + (rng() < flicks % 1 ? 1 : 0)
  for (let k = 0; k < whole; k++) glyphs[Math.floor(rng() * count)] = randomGlyph(rng)

  if (field.time >= field.nextAmbientAt) {
    dropBlob(field, rng() * viewWidth, viewTop + rng() * viewHeight, BlobSource.ambient)
    field.nextAmbientAt = field.time + ambientGap(rng)
  }

  let kept = 0
  for (const b of field.blobs) if (!isGone(b, field.time)) field.blobs[kept++] = b
  field.blobs.length = kept

  wave.fill(0)
  for (const b of field.blobs) shineBlob(field, b)
  for (let i = 0; i < count; i++) if (wave[i] > 1) wave[i] = 1
}
