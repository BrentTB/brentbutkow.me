import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routePaths } from '../routes/routes.paths'
import { routesMeta } from '../routes/routes.meta'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { HOME_TAB_ICON, IDLE_REST_MS } from './favicon-timeline'
import { useAnimatedFavicon } from './useAnimatedFavicon'
import type { Frame } from './favicon-timeline'

// jsdom has no canvas: the renderer records the frame, and toDataURL hands it back as the "image".
let lastDrawn: Frame | null = null
vi.mock('./favicon-renderer', () => ({
  drawFavicon: (_ctx: unknown, frame: Frame) => {
    lastDrawn = frame
  },
}))

const STATIC_HREFS = ['/favicon-32x32.png', '/favicon-16x16.png']
const gulagSort = `${routePaths.funStuff}${funStuffSubRoutes.gulagSort}`

const hrefs = () =>
  Array.from(document.head.querySelectorAll('link[rel="icon"]')).map((l) => l.getAttribute('href'))
const shown = () => hrefs()[0]?.replace('data:', '')

function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

function setReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}

function renderFavicon(path: string = routePaths.home) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
  )
  return renderHook(
    () => {
      useAnimatedFavicon()
      return useNavigate()
    },
    { wrapper }
  )
}

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('useAnimatedFavicon', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
    lastDrawn = null
    setReducedMotion(false)
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
    for (const href of STATIC_HREFS) {
      const link = document.createElement('link')
      link.rel = 'icon'
      link.href = href
      document.head.appendChild(link)
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as CanvasRenderingContext2D
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(
      () => `data:${lastDrawn?.text ?? ''}`
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.head.querySelectorAll('link[rel="icon"]').forEach((link) => link.remove())
  })

  it('keeps the static icon files on the home page at rest', () => {
    renderFavicon()
    expect(hrefs()).toEqual(STATIC_HREFS)
    expect(lastDrawn).toBeNull()
  })

  it('draws the page path on other pages, on every icon link', () => {
    renderFavicon(gulagSort)
    expect(hrefs()).toEqual(
      Array(STATIC_HREFS.length).fill(`data:${routesMeta[gulagSort].tabIcon}`)
    )
  })

  it('types the new path after navigating, then rests on it', () => {
    const { result } = renderFavicon()
    act(() => result.current(gulagSort))
    expect(shown()).toBe(HOME_TAB_ICON.slice(0, -1))
    advance(2000)
    expect(shown()).toBe(routesMeta[gulagSort].tabIcon)
    expect(lastDrawn?.cursor).toBeFalsy()
  })

  it('plays an idle animation after the rest, then goes back to the static files', () => {
    renderFavicon()
    advance(IDLE_REST_MS)
    expect(hrefs()).not.toEqual(STATIC_HREFS)
    advance(IDLE_REST_MS / 2)
    expect(hrefs()).toEqual(STATIC_HREFS)
  })

  it('shows zzz while hidden and types the path back in on return', () => {
    renderFavicon(gulagSort)
    setHidden(true)
    expect(shown()).toContain('z')
    advance(3000)
    expect(shown()).toContain('z')
    setHidden(false)
    advance(2000)
    expect(shown()).toBe(routesMeta[gulagSort].tabIcon)
  })

  it('under reduced motion, never animates but still shows each page path', () => {
    setReducedMotion(true)
    const { result } = renderFavicon()
    advance(IDLE_REST_MS * 3)
    expect(hrefs()).toEqual(STATIC_HREFS)
    setHidden(true)
    expect(hrefs()).toEqual(STATIC_HREFS)
    act(() => result.current(gulagSort))
    expect(shown()).toBe(routesMeta[gulagSort].tabIcon)
  })

  it('puts the static files back on unmount', () => {
    const { unmount } = renderFavicon(gulagSort)
    unmount()
    expect(hrefs()).toEqual(STATIC_HREFS)
  })
})
