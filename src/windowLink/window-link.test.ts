import { describe, expect, it } from 'vitest'
import {
  isBehind,
  Pane,
  parseMessage,
  PEER_TIMEOUT_MS,
  settlePanes,
  streamBetween,
  updatePeers,
  zoomOf,
} from './window-link'

const left: Pane = {
  x: 0,
  y: 0,
  width: 600,
  height: 800,
  frame: { x: 0, y: 0, width: 600, height: 900 },
  measured: true,
}
const right: Pane = {
  x: 700,
  y: 100,
  width: 600,
  height: 800,
  frame: { x: 700, y: 0, width: 600, height: 900 },
  measured: true,
}

describe('parseMessage', () => {
  it('reads a window and a goodbye', () => {
    expect(parseMessage({ id: 'a', pane: left })).toEqual({ id: 'a', pane: left })
    expect(parseMessage({ id: 'a', pane: null })).toEqual({ id: 'a', pane: null })
  })

  it.each([
    null,
    'hi',
    { pane: left },
    { id: 'a' },
    { id: 'a'.repeat(1000), pane: left },
    { id: 'a', pane: { ...left, x: '0' } },
    { id: 'a', pane: { ...left, width: Infinity } },
    { id: 'a', pane: { ...left, frame: null } },
  ])('turns down anything else (%j)', (data) => {
    expect(parseMessage(data)).toBeNull()
  })
})

describe('updatePeers', () => {
  it('follows a window as it moves, and forgets it when it leaves or goes quiet', () => {
    const met = updatePeers([], { id: 'a', pane: left }, 0)
    const moved = updatePeers(met, { id: 'a', pane: right }, 10)
    expect(moved).toEqual([{ id: 'a', pane: right, seenAt: 10 }])
    expect(updatePeers(moved, { id: 'a', pane: null }, 20)).toEqual([])
    const later = updatePeers(moved, { id: 'b', pane: left }, 10 + PEER_TIMEOUT_MS)
    expect(later.map(({ id }) => id)).toEqual(['b'])
  })
})

describe('settlePanes', () => {
  // What both halves of a 1200px split window report before a pointer has been over them.
  const centred: Pane = { ...left, x: 300, measured: false }

  it('leaves windows that are apart, or that are both measured, where they are', () => {
    const unmeasured = { ...right, measured: false }
    expect(settlePanes(left, unmeasured)).toEqual([left, unmeasured])
    expect(settlePanes(left, left)).toEqual([left, left])
  })

  it('puts the halves of a split window side by side once one is measured, in either order', () => {
    const rightHalf = { ...left, x: 600 }
    expect(settlePanes(left, centred)[1].x).toBe(600)
    expect(settlePanes(centred, left)[0].x).toBe(600)
    expect(settlePanes(rightHalf, centred)[1].x).toBe(0)
  })

  it('still draws between two halves that nobody has pointed at', () => {
    const [a, b] = settlePanes(centred, centred)
    expect([a.x, b.x]).toEqual([0, 600])
    expect(streamBetween(a, b, 5000).length).toBeGreaterThan(0)
  })
})

describe('isBehind', () => {
  const frame = { x: 0, y: 0, width: 1200, height: 900 }
  const half: Pane = { ...left, frame }
  const whole: Pane = { ...half, width: 1200 }

  it('tells the halves of a split window from tabs behind a whole one', () => {
    expect(isBehind(half, { ...half, x: 600 }, 1)).toBe(false)
    expect(isBehind(whole, half, 1)).toBe(true)
  })

  it('leaves other windows alone, however wide', () => {
    expect(isBehind(whole, { ...whole, frame: { ...frame, x: 1200 } }, 1)).toBe(false)
  })

  it.each([
    [0.8, 2],
    [1, 2],
    [1, 1],
    [1, 1.5],
  ])('still knows them apart at %s zoom on a %sx screen', (zoom, scale) => {
    const zoomed = (pane: Pane) => ({
      ...pane,
      width: pane.width / zoom,
      height: pane.height / zoom,
    })
    expect(zoomOf(zoomed(half), zoom * scale)).toBeCloseTo(zoom)
    expect(isBehind(zoomed(half), zoomed(half), zoom)).toBe(false)
    expect(isBehind(zoomed(whole), zoomed(half), zoom)).toBe(true)
  })
})

describe('streamBetween', () => {
  it('gives both windows the same picture at the same moment', () => {
    expect(streamBetween(left, right, 12_345)).toEqual(streamBetween(left, right, 12_345))
  })

  it('reaches into both windows, and moves', () => {
    const glyphs = streamBetween(left, right, 5000)
    expect(glyphs.some(({ x }) => x < left.width)).toBe(true)
    expect(glyphs.some(({ x }) => x > right.x)).toBe(true)
    expect(streamBetween(left, right, 5100)).not.toEqual(glyphs)
  })

  it('starts and ends all over both windows, not at one spot', () => {
    const glyphs = Array.from({ length: 40 }, (_, step) =>
      streamBetween(left, right, step * 700)
    ).flat()
    for (const { x, width, height } of [left, right]) {
      const inside = glyphs.filter((glyph) => glyph.x > x && glyph.x < x + width).map(({ y }) => y)
      expect(Math.max(...inside) - Math.min(...inside)).toBeGreaterThan(height / 2)
    }
  })

  it('draws nothing between windows exactly on top of each other', () => {
    expect(streamBetween(left, left, 0)).toEqual([])
  })
})
