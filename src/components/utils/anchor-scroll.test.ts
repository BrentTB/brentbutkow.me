import { afterEach, describe, expect, it, vi } from 'vitest'
import { anchorScrollTop, scrollToHashOrTop } from './anchor-scroll'

/** An element `top` pixels below the top of the current view. */
function elementAt(top: number) {
  const element = document.createElement('div')
  element.getBoundingClientRect = () => ({ top }) as DOMRect
  return element
}

const original = window.scrollY

afterEach(() => {
  window.scrollY = original
})

describe('anchorScrollTop', () => {
  it('is the element position on the page when nothing is in the way', () => {
    window.scrollY = 0
    expect(anchorScrollTop(elementAt(300))).toBe(300)
  })

  it('leaves room for whatever is pinned above it', () => {
    window.scrollY = 0
    expect(anchorScrollTop(elementAt(300), 106)).toBe(194)
  })

  it('accounts for how far the page is already scrolled', () => {
    window.scrollY = 500
    expect(anchorScrollTop(elementAt(-200), 100)).toBe(200)
  })

  /** Asking the page to scroll above its own top does nothing useful, so it is clamped. */
  it('never asks for a negative position', () => {
    window.scrollY = 0
    expect(anchorScrollTop(elementAt(10), 400)).toBe(0)
  })
})

describe('scrollToHashOrTop', () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

  afterEach(() => {
    scrollTo.mockClear()
    document.body.replaceChildren()
    window.history.replaceState(null, '', '/')
  })

  it('opens at the row the URL names', () => {
    const row = elementAt(900)
    row.id = 'some-row'
    document.body.append(row)
    window.history.replaceState(null, '', '/#some-row')
    scrollToHashOrTop()
    const [[, top]] = scrollTo.mock.calls as unknown as [[number, number]]
    // Near the row, with a little room above it.
    expect(top).toBeGreaterThan(800)
    expect(top).toBeLessThan(900)
  })

  it.each(['/', '/#nothing-here'])('opens at the top for %s', (url) => {
    window.history.replaceState(null, '', url)
    scrollToHashOrTop()
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })
})
