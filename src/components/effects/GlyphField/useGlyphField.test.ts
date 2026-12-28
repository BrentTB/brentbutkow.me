import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, renderHook } from '@testing-library/react'
import { GRID, SCROLL_FOLLOW } from './engine/config'
import { useGlyphField } from './useGlyphField'

const setSize = (canvas: HTMLCanvasElement, width: number, height: number) => {
  Object.defineProperty(canvas, 'clientWidth', { value: width, configurable: true })
  Object.defineProperty(canvas, 'clientHeight', { value: height, configurable: true })
}

// jsdom has no 2D canvas, so stub contexts record what the hook draws.
const stubCanvas = () => {
  const ctx = {
    clearRect: vi.fn(),
    fillText: vi.fn(),
    setTransform: vi.fn(),
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    globalCompositeOperation: 'source-over',
    canvas: null as HTMLCanvasElement | null,
    fillStyle: '',
    font: '',
    textBaseline: '',
    shadowColor: '',
    shadowBlur: 0,
  }
  const canvas = document.createElement('canvas')
  ctx.canvas = canvas
  vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  // As the stylesheet sizes it: the viewport plus the spare rows at each end.
  setSize(canvas, 240, 160 + 2 * SCROLL_FOLLOW.spareRows * GRID.cellHeight)
  return { canvas, ctx }
}
const stubContext = () => {
  const base = stubCanvas()
  const halo = stubCanvas()
  return { base, halo, refs: [{ current: base.canvas }, { current: halo.canvas }] as const }
}

let frames: FrameRequestCallback[] = []
let notifySize = () => {}
const disconnectSize = vi.fn()
beforeEach(() => {
  frames = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        notifySize = callback
      }
      observe() {}
      disconnect = disconnectSize
    }
  )
  // jsdom has no Range.getClientRects; report no text so the shield reads an empty page.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb))
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
})
afterEach(() => {
  // Unmount, so no hook's MutationObserver outlives the test environment.
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  disconnectSize.mockClear()
  scrollTo(0)
})

const scrollTo = (y: number) =>
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })

const runFrame = (ms: number) => {
  const pending = frames
  frames = []
  pending.forEach((cb) => cb(ms))
}

describe('useGlyphField', () => {
  it('no-ops when the canvas ref is empty', () => {
    expect(() =>
      renderHook(() => useGlyphField({ current: null }, { current: null }, false))
    ).not.toThrow()
    expect(frames).toHaveLength(0)
  })

  it('no-ops when there is no 2D context', () => {
    const canvas = document.createElement('canvas')
    vi.spyOn(canvas, 'getContext').mockReturnValue(null)
    renderHook(() => useGlyphField({ current: canvas }, { current: canvas }, false))
    expect(frames).toHaveLength(0)
  })

  it('animates: draws the glyphs, then asks for the next frame', () => {
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    runFrame(16)
    expect(base.ctx.fillText).toHaveBeenCalled()
    expect(frames).toHaveLength(1)
  })

  it('draws the cursor trail with a gold halo after the pointer moves', () => {
    const { halo, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 120, clientY: 80 }))
    let haloDrawn = false
    halo.ctx.fillText.mockImplementation(() => {
      if (halo.ctx.shadowBlur > 0) haloDrawn = true
    })
    runFrame(16)
    expect(haloDrawn).toBe(true)
  })

  it('paints one still frame and never animates under reduced motion', () => {
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], true))
    expect(base.ctx.fillText).toHaveBeenCalled()
    expect(frames).toHaveLength(0)
  })

  it('stops the loop and removes its listeners on unmount', () => {
    const { refs } = stubContext()
    const removed = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderHook(() => useGlyphField(refs[0], refs[1], false))
    unmount()
    expect(window.cancelAnimationFrame).toHaveBeenCalled()
    const types = removed.mock.calls.map(([type]) => type)
    expect(types).toEqual(expect.arrayContaining(['resize', 'pointermove', 'pointerdown']))
    expect(disconnectSize).toHaveBeenCalled()
  })

  const placedAtRow = (row: number) =>
    `translate3d(0, ${(row - SCROLL_FOLLOW.spareRows) * GRID.cellHeight}px, 0)`

  it('leaves short scrolls to the browser, so the canvases move with the text', () => {
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    expect(base.canvas.style.transform).toBe(placedAtRow(0))
    scrollTo(GRID.cellHeight * SCROLL_FOLLOW.hopRows - 1)
    runFrame(16)
    expect(base.canvas.style.transform).toBe(placedAtRow(0))
  })

  it('hops both canvases by whole rows to stay around the viewport', () => {
    const { base, halo, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    const row = SCROLL_FOLLOW.hopRows + 30
    scrollTo(GRID.cellHeight * row + 7)
    runFrame(16)
    expect(base.canvas.style.transform).toBe(placedAtRow(row))
    expect(halo.canvas.style.transform).toBe(base.canvas.style.transform)
  })

  it('has more spare rows than it scrolls between hops', () => {
    expect(SCROLL_FOLLOW.spareRows).toBeGreaterThan(SCROLL_FOLLOW.hopRows)
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    expect(base.canvas.style.getPropertyValue('--glyph-spare')).toBe(
      `${SCROLL_FOLLOW.spareRows * GRID.cellHeight}px`
    )
  })

  it('redraws at the new size when the canvas changes size without a window resize', () => {
    const { base, halo, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    base.ctx.fillText.mockClear()
    setSize(base.canvas, 300, 400)
    notifySize()
    for (const { canvas } of [base, halo]) {
      expect([canvas.width, canvas.height]).toEqual([300, 400])
    }
    expect(base.ctx.fillText).toHaveBeenCalled()
  })

  it('keeps its glyphs when the window resizes but the canvas does not, as when a toolbar slides', () => {
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], true))
    base.ctx.fillText.mockClear()
    window.dispatchEvent(new Event('resize'))
    expect(base.ctx.fillText).not.toHaveBeenCalled()
  })

  it('follows the scroll under reduced motion with a fresh still frame', () => {
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], true))
    base.ctx.fillText.mockClear()
    const row = SCROLL_FOLLOW.hopRows + 2
    scrollTo(GRID.cellHeight * row + 5)
    window.dispatchEvent(new Event('scroll'))
    expect(base.canvas.style.transform).toBe(placedAtRow(row))
    expect(base.ctx.fillText).toHaveBeenCalled()
    expect(frames).toHaveLength(0)
  })
})
