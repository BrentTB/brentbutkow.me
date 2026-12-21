import { describe, expect, it, vi } from 'vitest'
import { CURSOR_GLOW, TEXT_SHIELD } from './config'
import { createField, GLYPHS } from './field'
import { createFieldPainter } from './render'

const stubCtx = () =>
  ({
    clearRect: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    font: '',
    textBaseline: '',
    shadowColor: '',
    shadowBlur: 0,
  }) as unknown as CanvasRenderingContext2D & {
    clearRect: ReturnType<typeof vi.fn>
    fillText: ReturnType<typeof vi.fn>
  }

const setup = () => {
  let n = 0
  const field = createField(120, 60, () => (n = (n + 0.37) % 1))
  const base = stubCtx()
  const halo = stubCtx()
  const painter = createFieldPainter(base, halo, field.glyphs.length, 120, 60)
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
})
