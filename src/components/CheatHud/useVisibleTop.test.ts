import { cleanup, renderHook } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useVisibleTop, VISIBLE_TOP_VAR } from './useVisibleTop'

const stubViewport = (offsetTop: number) => {
  const viewport = Object.assign(new EventTarget(), { offsetTop })
  vi.stubGlobal('visualViewport', viewport)
  return viewport
}
const visibleTop = () => document.documentElement.style.getPropertyValue(VISIBLE_TOP_VAR)

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('useVisibleTop', () => {
  it.each(['scroll', 'resize'])('follows the visible area on a viewport %s', (type) => {
    const viewport = stubViewport(0)
    renderHook(() => useVisibleTop())
    expect(visibleTop()).toBe('0px')
    viewport.offsetTop = 180
    viewport.dispatchEvent(new Event(type))
    expect(visibleTop()).toBe('180px')
  })

  it('cleans up on unmount', () => {
    const viewport = stubViewport(50)
    const { unmount } = renderHook(() => useVisibleTop())
    unmount()
    viewport.dispatchEvent(new Event('scroll'))
    expect(visibleTop()).toBe('')
  })

  it('does nothing in a browser without visualViewport', () => {
    vi.stubGlobal('visualViewport', undefined)
    renderHook(() => useVisibleTop())
    expect(visibleTop()).toBe('')
  })

  it('moves the popup and the HUD, in both orientations', () => {
    const scss = readFileSync('src/components/CheatHud/CheatHud.module.scss', 'utf8')
    expect(scss).toContain(`var(${VISIBLE_TOP_VAR}, 0px)`)
    expect(scss.match(/top: calc\(.* \+ #\{\$visible-top\}\)/g)).toHaveLength(3)
  })
})
