import { describe, expect, it, vi } from 'vitest'
import { CURSOR_GLOW, GRID, TEXT_SHIELD } from './config'
import { createField, GLYPHS, scrollField } from './field'
import { createFieldPainter } from './render'

const stubCtx = (pixelRatio = 1) =>
  ({
    canvas: { width: 120 * pixelRatio, height: 60 * pixelRatio },
    clearRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    globalCompositeOperation: 'source-over',
    fillStyle: '',
    font: '',
    textBaseline: '',
    shadowColor: '',
    shadowBlur: 0,
  }) as unknown as CanvasRenderingContext2D & {
    clearRect: ReturnType<typeof vi.fn>
    fillText: ReturnType<typeof vi.fn>
    drawImage: ReturnType<typeof vi.fn>
  }

const setup = (pixelRatio = 1) => {
  let n = 0
  const field = createField(120, 60, () => (n = (n + 0.37) % 1))
  const base = stubCtx(pixelRatio)
  const halo = stubCtx(pixelRatio)
  const painter = createFieldPainter(base, halo, field.glyphs.length, 120, 60, pixelRatio)
  return { field, base, halo, painter }
}

describe('createFieldPainter', () => {
  it('draws every visible glyph on the first paint', () => {
    const { field, base, painter } = setup()
    painter.paint(field)
    expect(base.fillText).toHaveBeenCalledTimes(field.glyphs.length)
  })

  it('repaints nothing when nothing changed', () => {
    const { field, base, painter } = setup()
    painter.paint(field)
    base.fillText.mockClear()
    painter.paint(field)
    expect(base.fillText).not.toHaveBeenCalled()
  })

  it('repaints only the cell whose glyph changed, clearing it first', () => {
    const { field, base, painter } = setup()
    painter.paint(field)
    base.fillText.mockClear()
    base.clearRect.mockClear()
    field.glyphs[3] = GLYPHS.find((g) => g !== field.glyphs[3]) ?? GLYPHS[0]
    painter.paint(field)
    expect(base.fillText).toHaveBeenCalledTimes(1)
    expect(base.fillText.mock.calls[0][0]).toBe(field.glyphs[3])
    expect(base.clearRect).toHaveBeenCalledTimes(1)
  })

  it('moves a hot cell to the halo layer and clears it from the base', () => {
    const { field, base, halo, painter } = setup()
    painter.paint(field)
    base.fillText.mockClear()
    field.heat[5] = CURSOR_GLOW.haloThreshold + 0.5
    painter.paint(field)
    expect(base.clearRect).toHaveBeenCalledTimes(1)
    expect(base.fillText).not.toHaveBeenCalled()
    expect(halo.fillText).toHaveBeenCalledTimes(1)
  })

  it('repaints everything after invalidate', () => {
    const { field, base, painter } = setup()
    painter.paint(field)
    base.fillText.mockClear()
    painter.invalidate()
    painter.paint(field)
    expect(base.fillText).toHaveBeenCalledTimes(field.glyphs.length)
  })
  it('dims the cursor glow behind text: a shielded hot cell stays off the halo layer', () => {
    const { field, base, halo, painter } = setup()
    painter.paint(field)
    field.heat[5] = 1
    field.mask[5] = TEXT_SHIELD.behind
    painter.paint(field)
    expect(halo.fillText).not.toHaveBeenCalled()
    expect(base.fillText).toHaveBeenCalled()
  })

  it('on a whole-row scroll, copies the drawn rows and paints only the rows scrolled in', () => {
    const { field, base, painter } = setup(2)
    painter.paint(field)
    base.fillText.mockClear()
    scrollField(field, 1)
    painter.paint(field)
    expect(base.drawImage).toHaveBeenCalledWith(base.canvas, 0, -GRID.cellHeight * 2)
    expect(base.fillText).toHaveBeenCalledTimes(field.cols)
    const ys = base.fillText.mock.calls.map(([, , y]) => Math.floor(y / GRID.cellHeight))
    expect(new Set(ys)).toEqual(new Set([field.rows - 1]))
  })

  it('on a scroll up, paints only the rows scrolled in at the top', () => {
    const { field, base, painter } = setup()
    painter.paint(field)
    base.fillText.mockClear()
    scrollField(field, -1)
    painter.paint(field)
    expect(base.drawImage).toHaveBeenCalledWith(base.canvas, 0, GRID.cellHeight)
    const ys = base.fillText.mock.calls.map(([, , y]) => Math.floor(y / GRID.cellHeight))
    expect(new Set(ys)).toEqual(new Set([0]))
  })

  it('repaints everything after a scroll past the whole field', () => {
    const { field, base, painter } = setup()
    painter.paint(field)
    base.fillText.mockClear()
    scrollField(field, field.rows + 2)
    painter.paint(field)
    expect(base.drawImage).not.toHaveBeenCalled()
    expect(base.fillText).toHaveBeenCalledTimes(field.glyphs.length)
  })

  it('repaints everything when a row is not a whole number of device pixels', () => {
    const pixelRatio = 1.33
    const { field, base, painter } = setup(pixelRatio)
    expect(Number.isInteger(GRID.cellHeight * pixelRatio)).toBe(false)
    painter.paint(field)
    base.fillText.mockClear()
    scrollField(field, 1)
    painter.paint(field)
    expect(base.drawImage).not.toHaveBeenCalled()
    expect(base.fillText).toHaveBeenCalledTimes(field.glyphs.length)
  })
})
