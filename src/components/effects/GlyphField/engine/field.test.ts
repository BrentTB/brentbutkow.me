import { describe, expect, it } from 'vitest'
import { AMBIENT_BLOB, CLICK_BLOB, CURSOR_GLOW, GRID } from './config'
import {
  BlobSource,
  clickBlob,
  createField,
  dropBlob,
  GLYPHS,
  rowAt,
  scrollField,
  stepField,
  warmTrail,
  type Field,
} from './field'

const W = 960
const H = 600

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** A field with ambient blobs pushed far into the future, so only the blobs a test drops exist. */
const quietField = (): Field => {
  const field = createField(W, H, seeded(7))
  field.nextAmbientAt = Infinity
  return field
}

const run = (field: Field, seconds: number, dt = 1 / 60, viewTop = 0) => {
  for (let t = 0; t < seconds; t += dt) stepField(field, dt, W, H, viewTop)
}

const maxOf = (a: Float32Array) => a.reduce((m, v) => Math.max(m, v), 0)

describe('createField', () => {
  it('covers the viewport with one glyph per cell, all from the glyph set', () => {
    const field = createField(W, H, seeded(1))
    expect(field.cols).toBe(Math.ceil(W / GRID.cellWidth))
    expect(field.rows).toBe(Math.ceil(H / GRID.cellHeight))
    expect(field.glyphs).toHaveLength(field.cols * field.rows)
    expect(field.glyphs.every((g) => GLYPHS.includes(g))).toBe(true)
  })

  it('rests near the configured brightness', () => {
    const field = createField(W, H, seeded(2))
    const mean = field.base.reduce((s, v) => s + v, 0) / field.base.length
    expect(mean).toBeCloseTo(GRID.brightness, 2)
  })
})

describe('ambient blobs', () => {
  it('appear on their own, light up the field, and expire after their lifetime', () => {
    const field = createField(W, H, seeded(3))
    run(field, 1)
    expect(field.blobs.some((b) => b.source === BlobSource.ambient)).toBe(true)
    expect(maxOf(field.wave)).toBeGreaterThan(0)

    field.nextAmbientAt = Infinity
    run(field, AMBIENT_BLOB.lifeSeconds + 0.1)
    expect(field.blobs).toHaveLength(0)
    expect(maxOf(field.wave)).toBe(0)
  })
})

describe('clickBlob', () => {
  it('ignores a second click inside the cooldown', () => {
    const field = quietField()
    expect(clickBlob(field, 100, 100)).toBe(true)
    run(field, CLICK_BLOB.cooldownSeconds / 2)
    expect(clickBlob(field, 200, 100)).toBe(false)
    run(field, CLICK_BLOB.cooldownSeconds)
    expect(clickBlob(field, 300, 100)).toBe(true)
  })

  it('keeps at most the cap of click blobs alive, fading the oldest out early', () => {
    const field = quietField()
    const clicks = CLICK_BLOB.maxOnScreen + 2
    for (let n = 0; n < clicks; n++) {
      clickBlob(field, 100 + n * 40, 300)
      run(field, CLICK_BLOB.cooldownSeconds + 0.05)
    }
    const live = field.blobs.filter((b) => b.source === BlobSource.click && b.evictedAt === null)
    expect(live).toHaveLength(CLICK_BLOB.maxOnScreen)

    run(field, CLICK_BLOB.evictFadeSeconds + 0.05)
    expect(field.blobs.filter((b) => b.evictedAt !== null)).toHaveLength(0)
  })

  it('never evicts ambient blobs', () => {
    const field = quietField()
    dropBlob(field, 480, 300, BlobSource.ambient)
    for (let n = 0; n < CLICK_BLOB.maxOnScreen + 1; n++) {
      clickBlob(field, 100, 100)
      run(field, CLICK_BLOB.cooldownSeconds + 0.05)
    }
    const ambient = field.blobs.filter((b) => b.source === BlobSource.ambient)
    expect(ambient).toHaveLength(1)
    expect(ambient[0].evictedAt).toBeNull()
  })

  it('shines dimmer than an ambient blob of the same age', () => {
    const peakAfter = (source: BlobSource) => {
      const field = quietField()
      dropBlob(field, W / 2, H / 2, source)
      run(field, 1)
      return maxOf(field.wave)
    }
    const click = peakAfter(BlobSource.click)
    const ambient = peakAfter(BlobSource.ambient)
    expect(click).toBeGreaterThan(0)
    expect(click).toBeLessThan(ambient)
  })

  it('expires after the click lifetime', () => {
    const field = quietField()
    clickBlob(field, W / 2, H / 2)
    run(field, CLICK_BLOB.lifeSeconds + 0.1)
    expect(field.blobs).toHaveLength(0)
  })
})

describe('warmTrail', () => {
  const cellAt = (field: Field, x: number, y: number) =>
    Math.floor(y / GRID.cellHeight) * field.cols + Math.floor(x / GRID.cellWidth)

  it('heats the cells under the cursor and leaves cells past the radius cold', () => {
    const field = quietField()
    warmTrail(field, 480, 300, 480, 300)
    expect(field.heat[cellAt(field, 480, 300)]).toBeGreaterThan(CURSOR_GLOW.haloThreshold)
    expect(field.heat[cellAt(field, 480 + CURSOR_GLOW.radius + GRID.cellWidth * 2, 300)]).toBe(0)
  })

  it('leaves an unbroken trail along a fast move', () => {
    const field = quietField()
    warmTrail(field, 100, 300, 800, 300)
    for (let x = 100; x <= 800; x += GRID.cellWidth) {
      expect(field.heat[cellAt(field, x, 300)]).toBeGreaterThan(0)
    }
  })

  it('cools off over time', () => {
    const field = quietField()
    warmTrail(field, 480, 300, 480, 300)
    const i = cellAt(field, 480, 300)
    const hot = field.heat[i]
    run(field, CURSOR_GLOW.coolSeconds * 3)
    expect(field.heat[i]).toBeLessThan(hot * 0.1)
  })
})

describe('scrollField', () => {
  const rowOf = (field: Field, row: number) =>
    field.glyphs.slice(row * field.cols, (row + 1) * field.cols)

  it('shifts rows up by whole rows when the page scrolls down, with fresh rows below', () => {
    const field = quietField()
    const keep = rowOf(field, 3)
    const heat = field.heat
    heat[3 * field.cols] = 0.8
    scrollField(field, 2)
    expect(field.topRow).toBe(2)
    expect(rowOf(field, 1)).toEqual(keep)
    expect(field.heat[field.cols]).toBeCloseTo(0.8)
    const fresh = field.heat.subarray((field.rows - 2) * field.cols)
    expect(fresh.every((v) => v === 0)).toBe(true)
    expect(field.glyphs.every((g) => GLYPHS.includes(g))).toBe(true)
  })

  it('shifts rows down when the page scrolls up, with fresh rows above', () => {
    const field = quietField()
    const keep = rowOf(field, 0)
    field.heat[0] = 0.8
    scrollField(field, -3)
    expect(rowOf(field, 3)).toEqual(keep)
    expect(field.heat[3 * field.cols]).toBeCloseTo(0.8)
    expect(field.heat.subarray(0, 3 * field.cols).every((v) => v === 0)).toBe(true)
  })

  it('refreshes every row after a jump past the whole field', () => {
    const field = quietField()
    field.heat.fill(0.5)
    scrollField(field, field.rows * 4)
    expect(field.heat.every((v) => v === 0)).toBe(true)
    expect(field.glyphs.every((g) => GLYPHS.includes(g))).toBe(true)
    const mean = field.base.reduce((s, v) => s + v, 0) / field.base.length
    expect(mean).toBeCloseTo(GRID.brightness, 2)
  })

  it('does nothing when the top row is unchanged', () => {
    const field = quietField()
    const before = [...field.glyphs]
    scrollField(field, 0)
    expect(field.glyphs).toEqual(before)
  })
})

describe('page coordinates', () => {
  it('lights a blob where it sits on the page, wherever the field has scrolled to', () => {
    const lit = (topRow: number) => {
      const field = quietField()
      scrollField(field, topRow)
      dropBlob(field, W / 2, 2000, BlobSource.ambient)
      run(field, 1)
      return field
    }
    const offPage = lit(0)
    expect(maxOf(offPage.wave)).toBe(0)
    const onPage = lit(rowAt(2000 - H / 2))
    expect(maxOf(onPage.wave)).toBeGreaterThan(0)
  })

  it('a blob keeps its page position as the field scrolls past it', () => {
    const field = quietField()
    dropBlob(field, W / 2, H / 2, BlobSource.ambient)
    run(field, 0.5)
    const litRows = (f: Field) => {
      const rows: number[] = []
      for (let r = 0; r < f.rows; r++) {
        if (f.wave.subarray(r * f.cols, (r + 1) * f.cols).some((v) => v > 0)) rows.push(r)
      }
      return rows
    }
    const before = litRows(field)
    scrollField(field, 5)
    stepField(field, 0, W, H, 5 * GRID.cellHeight)
    expect(litRows(field)).toEqual(before.map((r) => r - 5).filter((r) => r >= 0))
  })

  it('warms the trail on the page row the cursor is over', () => {
    const field = quietField()
    scrollField(field, 10)
    const pageY = 10 * GRID.cellHeight + 300
    warmTrail(field, 480, pageY, 480, pageY)
    const i = (rowAt(pageY) - field.topRow) * field.cols + Math.floor(480 / GRID.cellWidth)
    expect(field.heat[i]).toBeGreaterThan(CURSOR_GLOW.haloThreshold)
  })

  it('spawns ambient blobs only inside the current viewport', () => {
    const field = createField(W, H, seeded(11))
    const viewTop = 5000
    for (let n = 0; n < 20; n++) {
      field.nextAmbientAt = field.time
      run(field, 1 / 60, 1 / 60, viewTop)
    }
    const ambient = field.blobs.filter((b) => b.source === BlobSource.ambient)
    expect(ambient.length).toBeGreaterThan(10)
    for (const b of ambient) {
      expect(b.y).toBeGreaterThanOrEqual(viewTop)
      expect(b.y).toBeLessThan(viewTop + H)
    }
  })
})
