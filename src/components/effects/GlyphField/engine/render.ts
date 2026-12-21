import { CURSOR_GLOW, GRID } from './config'
import type { Field } from './field'

type Rgb = readonly [number, number, number]

// Glyph colour = page ink → steel by resting brightness, → white by blob light, → gold by cursor heat.
const INK: Rgb = [11, 12, 15]
const STEEL: Rgb = [92, 108, 126]
const WHITE: Rgb = [246, 242, 234]
const GOLD: Rgb = [255, 194, 104]
const HALO = 'rgba(255, 190, 100, 0.85)'
const HALO_BLUR = 10
const BASELINE_NUDGE = 2

// Each channel is quantized to LEVELS steps so every fillStyle string is built once, up front.
const LEVELS = 12
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const PALETTE: readonly string[] = (() => {
  const out: string[] = []
  for (let b = 0; b < LEVELS; b++) {
    for (let w = 0; w < LEVELS; w++) {
      for (let g = 0; g < LEVELS; g++) {
        let c = mix(INK, STEEL, b / (LEVELS - 1))
        c = mix(c, WHITE, (w / (LEVELS - 1)) * 0.95)
        c = mix(c, GOLD, g / (LEVELS - 1))
        out.push(`rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`)
      }
    }
  }
  return out
})()

const level = (v: number): number => {
  const n = Math.round(v * (LEVELS - 1))
  return n < 0 ? 0 : n > LEVELS - 1 ? LEVELS - 1 : n
}
const colourIndex = (b: number, w: number, g: number): number =>
  level(b) * LEVELS * LEVELS + level(w) * LEVELS + level(g)

/** Palette index 0 is invisible ink; a hot cell is drawn on the halo layer instead of the base. */
const EMPTY = 0
const ON_HALO_LAYER = -1
const UNKNOWN = -2

export interface FieldPainter {
  /** Paints the field's current state. */
  paint: (field: Field) => void
  /** Forces a full repaint on the next `paint` (after a resize or a late web-font load). */
  invalidate: () => void
}

const setFont = (ctx: CanvasRenderingContext2D) => {
  ctx.font = `${GRID.fontPx}px 'IBM Plex Mono', ui-monospace, monospace`
  ctx.textBaseline = 'top'
}

/**
 * Paints a field across two transparent canvases. The base layer only repaints cells whose glyph or
 * colour changed since the last frame — most of the field sits still — so a frame costs a fraction
 * of a full redraw. When the field scrolls by whole rows, the base layer copies itself up or down
 * and paints just the rows that scrolled in. Hot cells near the cursor go on the halo layer, which is
 * small and fully redrawn each frame, so their soft gold blur never leaves stale smudges on the base.
 *
 * `width` × `height` is the canvas size in CSS px; `pixelRatio` is the device px per CSS px it was
 * scaled by.
 */
export function createFieldPainter(
  base: CanvasRenderingContext2D,
  halo: CanvasRenderingContext2D,
  cellCount: number,
  width: number,
  height: number,
  pixelRatio: number
): FieldPainter {
  const drawnColour = new Int16Array(cellCount).fill(UNKNOWN)
  const drawnGlyph: string[] = new Array<string>(cellCount).fill('')
  const hotCells = new Int32Array(cellCount)
  let haloWasDrawn = false
  let drawnTopRow = Number.NaN

  const invalidate = () => {
    base.clearRect(0, 0, width, height)
    drawnColour.fill(UNKNOWN)
  }

  /** Moves what is already drawn by `shift` rows (positive = up) and blanks the rows it exposes. */
  const scrollDrawn = (shift: number, cols: number, rows: number) => {
    const ch = GRID.cellHeight
    const moved = Math.abs(shift)
    // A shift that is not a whole number of device px would resample, and blur, every glyph.
    const devicePx = moved * ch * pixelRatio
    const { canvas } = base
    if (
      moved >= rows ||
      canvas.width === 0 ||
      canvas.height === 0 ||
      Math.abs(devicePx - Math.round(devicePx)) > 1e-6
    ) {
      invalidate()
      return
    }
    const count = cols * rows
    const cells = moved * cols
    base.save()
    // Device px, 1:1, so the copy is pixel-exact.
    base.setTransform(1, 0, 0, 1, 0, 0)
    base.globalCompositeOperation = 'copy'
    base.drawImage(canvas, 0, -Math.sign(shift) * Math.round(devicePx))
    base.restore()
    if (shift > 0) {
      drawnColour.copyWithin(0, cells, count)
      drawnGlyph.copyWithin(0, cells, count)
      drawnColour.fill(UNKNOWN, count - cells, count)
      base.clearRect(0, (rows - moved) * ch, width, height)
    } else {
      drawnColour.copyWithin(cells, 0, count - cells)
      drawnGlyph.copyWithin(cells, 0, count - cells)
      drawnColour.fill(UNKNOWN, 0, cells)
      base.clearRect(0, 0, width, moved * ch)
    }
  }

  const paint = (field: Field) => {
    const { cols, rows, glyphs, base: rest, wave, heat, mask } = field
    const { cellWidth: cw, cellHeight: ch } = GRID
    if (field.topRow !== drawnTopRow) {
      if (!Number.isNaN(drawnTopRow)) scrollDrawn(field.topRow - drawnTopRow, cols, rows)
      drawnTopRow = field.topRow
    }
    setFont(base)

    let hot = 0
    let current = -1
    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i++) {
        const m = mask[i]
        const gold = heat[i] * m
        let k: number
        if (gold > CURSOR_GLOW.haloThreshold) {
          hotCells[hot++] = i
          k = ON_HALO_LAYER
        } else {
          k = colourIndex(rest[i] * (0.5 + 0.5 * m), wave[i] * m, gold)
        }
        const glyph = glyphs[i]
        if (k === drawnColour[i] && (k <= EMPTY || glyph === drawnGlyph[i])) continue
        const x = col * cw
        const y = row * ch
        if (drawnColour[i] !== UNKNOWN) base.clearRect(x, y, cw, ch)
        drawnColour[i] = k
        drawnGlyph[i] = glyph
        if (k <= EMPTY) continue
        if (k !== current) {
          base.fillStyle = PALETTE[k]
          current = k
        }
        base.fillText(glyph, x, y + BASELINE_NUDGE)
      }
    }

    if (haloWasDrawn) halo.clearRect(0, 0, width, height)
    haloWasDrawn = hot > 0
    if (hot === 0) return
    setFont(halo)
    halo.shadowColor = HALO
    halo.shadowBlur = HALO_BLUR
    for (let h = 0; h < hot; h++) {
      const i = hotCells[h]
      halo.fillStyle =
        PALETTE[colourIndex(Math.max(rest[i], 0.5), wave[i] * 0.5, heat[i] * mask[i])]
      halo.fillText(glyphs[i], (i % cols) * cw, Math.floor(i / cols) * ch + BASELINE_NUDGE)
    }
    halo.shadowBlur = 0
  }

  return { paint, invalidate }
}
