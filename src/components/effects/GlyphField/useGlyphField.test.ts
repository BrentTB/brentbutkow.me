import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, renderHook } from '@testing-library/react'
import { GRID } from './engine/config'
import { useGlyphField } from './useGlyphField'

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
  Object.defineProperty(canvas, 'clientWidth', { value: 240 })
  Object.defineProperty(canvas, 'clientHeight', { value: 160 })
  return { canvas, ctx }
}
const stubContext = () => {
  const base = stubCanvas()
  const halo = stubCanvas()
  return { base, halo, refs: [{ current: base.canvas }, { current: halo.canvas }] as const }
}

let frames: FrameRequestCallback[] = []
beforeEach(() => {
  frames = []
  // jsdom has no Range.getClientRects; report no text so the shield reads an empty page.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb))
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
})
afterEach(() => {
  // Unmount, so no hook's MutationObserver outlives the test environment.
  cleanup()
  vi.restoreAllMocks()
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
  })

  it('slides both canvases up by the part of the scroll past the last whole row', () => {
    const { base, halo, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    const rest = 7
    scrollTo(GRID.cellHeight * 3 + rest)
    runFrame(16)
    expect(base.canvas.style.transform).toBe(`translate3d(0, ${-rest}px, 0)`)
    expect(halo.canvas.style.transform).toBe(base.canvas.style.transform)
  })

  it('makes the canvases one glyph row taller than the viewport', () => {
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], false))
    expect(base.canvas.style.getPropertyValue('--glyph-spare-row')).toBe(`${GRID.cellHeight}px`)
  })

  it('follows the scroll under reduced motion with a fresh still frame', () => {
    const { base, refs } = stubContext()
    renderHook(() => useGlyphField(refs[0], refs[1], true))
    base.ctx.fillText.mockClear()
    scrollTo(GRID.cellHeight * 2 + 5)
    window.dispatchEvent(new Event('scroll'))
    expect(base.canvas.style.transform).toBe('translate3d(0, -5px, 0)')
    expect(base.ctx.fillText).toHaveBeenCalled()
    expect(frames).toHaveLength(0)
  })
})
