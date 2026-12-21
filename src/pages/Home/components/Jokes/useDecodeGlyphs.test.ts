import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { GLYPHS } from '../../../../components/effects/GlyphField/engine/field'
import { DECODE_MS, useDecodeGlyphs } from './useDecodeGlyphs'

let frames: Map<number, FrameRequestCallback>
let nextId: number

// Runs every queued animation frame at timestamp `now`.
const flushFrame = (now: number) =>
  act(() => {
    const queued = [...frames.values()]
    frames.clear()
    queued.forEach((callback) => callback(now))
  })

const setReducedMotion = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches, media: query }))

// A fixed "random" keeps glyph choice and reveal jitter deterministic.
const fixedRandom = () => 0.5

const renderDecode = (text: string) =>
  renderHook(({ text }) => useDecodeGlyphs(text, fixedRandom), { initialProps: { text } })

beforeEach(() => {
  frames = new Map()
  nextId = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++nextId, callback)
    return nextId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
  setReducedMotion(false)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useDecodeGlyphs', () => {
  it('covers nothing on the first text', () => {
    const { result } = renderDecode('first joke')
    expect(result.current).toEqual([])
    expect(frames.size).toBe(0)
  })

  it('covers every non-space character of a new text with a glyph straight away', () => {
    const { result, rerender } = renderDecode('first joke')
    rerender({ text: 'new joke' })

    expect(result.current).toHaveLength('new joke'.length)
    result.current.forEach((glyph, i) => {
      if ('new joke'[i] === ' ') expect(glyph).toBeNull()
      else expect(GLYPHS).toContain(glyph)
    })
  })

  it('uncovers characters as time passes, then clears the overlay', () => {
    const { result, rerender } = renderDecode('first joke')
    rerender({ text: 'new joke here' })

    flushFrame(0)
    flushFrame(DECODE_MS / 2)
    const covered = result.current.filter((glyph) => glyph !== null).length
    expect(covered).toBeGreaterThan(0)
    expect(covered).toBeLessThan('new joke here'.replace(/ /g, '').length)

    flushFrame(DECODE_MS)
    expect(result.current).toEqual([])
    expect(frames.size).toBe(0)
  })

  it('covers nothing when the user prefers reduced motion', () => {
    setReducedMotion(true)
    const { result, rerender } = renderDecode('first joke')
    rerender({ text: 'second joke' })
    expect(result.current).toEqual([])
    expect(frames.size).toBe(0)
  })

  it('cancels the pending frame on unmount', () => {
    const { rerender, unmount } = renderDecode('first joke')
    rerender({ text: 'second joke' })
    expect(frames.size).toBe(1)
    unmount()
    expect(frames.size).toBe(0)
  })
})
