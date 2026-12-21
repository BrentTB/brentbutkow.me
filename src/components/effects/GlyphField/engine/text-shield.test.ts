import { describe, expect, it } from 'vitest'
import { GRID, TEXT_SHIELD } from './config'
import { createField, rowAt, scrollField } from './field'
import { shieldText, type ShieldBox } from './text-shield'

const cell = (cols: number, x: number, y: number) =>
  Math.floor(y / GRID.cellHeight) * cols + Math.floor(x / GRID.cellWidth)

const box = (left: number, top: number, pinned = false): ShieldBox => ({
  left,
  top,
  right: left + 100,
  bottom: top + 20,
  pinned,
})

describe('shieldText', () => {
  it('dims light behind text, softens the edge, and leaves the rest alone', () => {
    const field = createField(600, 400, Math.random)
    shieldText(field, [box(200, 200)], 0, 0)
    expect(field.mask[cell(field.cols, 250, 210)]).toBeCloseTo(TEXT_SHIELD.behind)
    const edgeX = 200 + 100 + TEXT_SHIELD.padding + GRID.cellWidth
    expect(field.mask[cell(field.cols, edgeX, 210)]).toBeCloseTo(TEXT_SHIELD.edge)
    expect(field.mask[cell(field.cols, 50, 50)]).toBe(1)
  })

  it('follows scrolling text but not pinned text', () => {
    const field = createField(600, 400, Math.random)
    scrollField(field, rowAt(300))
    shieldText(field, [box(200, 500), box(200, 40, true)], 0, 300)
    expect(field.mask[cell(field.cols, 250, 210)]).toBeCloseTo(TEXT_SHIELD.behind)
    expect(field.mask[cell(field.cols, 250, 50)]).toBeCloseTo(TEXT_SHIELD.behind)
  })

  it('keeps pinned text in place when the scroll is between whole rows', () => {
    const field = createField(600, 400, Math.random)
    const scrollY = 310
    scrollField(field, rowAt(scrollY))
    const rest = scrollY - field.topRow * GRID.cellHeight
    shieldText(field, [box(200, 40, true)], 0, scrollY)
    // The canvas slides up by `rest`, so viewport y 50 sits at canvas y 50 + rest.
    expect(field.mask[cell(field.cols, 250, 50 + rest)]).toBeCloseTo(TEXT_SHIELD.behind)
  })

  it('resets cells once the text has scrolled away', () => {
    const field = createField(600, 400, Math.random)
    shieldText(field, [box(200, 200)], 0, 0)
    scrollField(field, rowAt(1000))
    shieldText(field, [box(200, 200)], 0, 1000)
    expect(field.mask.every((v) => v === 1)).toBe(true)
  })
})
