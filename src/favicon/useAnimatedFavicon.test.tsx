import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routePaths } from '../routes/routes.paths'
import { routesMeta } from '../routes/routes.meta'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import {
  CHAR_MS,
  CHROME_MIN_FRAME_MS,
  compile,
  HOME_TAB_ICON,
  IDLE_ANIMATIONS,
  IDLE_REST_MS,
  idleSteps,
  toggleSteps,
} from './favicon-timeline'
import { killProcess, ProcessName, restartProcesses } from '../processes/processes'
import { useAnimatedFavicon } from './useAnimatedFavicon'
import { FunModeProvider } from '../contexts/FunModeProvider'
import { useFunMode } from '../contexts/useFunMode'
import type { Frame } from './favicon-timeline'

// jsdom has no canvas: the renderer records the frame, and toDataURL hands it back as the "image".
let lastDrawn: Frame | null = null
vi.mock('./favicon-renderer', () => ({
  drawFavicon: (_ctx: unknown, frame: Frame) => {
    lastDrawn = frame
  },
}))

const STATIC_HREFS = ['/favicon-32x32.png', '/favicon-16x16.png']
const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FIREFOX_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0'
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

let setFunMode: (on: boolean) => void = () => {}

function renderFavicon(path: string = routePaths.home) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[path]}>
      <FunModeProvider>{children}</FunModeProvider>
    </MemoryRouter>
  )
  return renderHook(
    () => {
      useAnimatedFavicon()
      setFunMode = useFunMode().setIsFunMode
      return useNavigate()
    },
    { wrapper }
  )
}

/** The longest idle animation on the home page, so a test can wait out whichever one plays. */
const LONGEST_IDLE_MS = Math.max(
  ...IDLE_ANIMATIONS.map((animation) =>
    compile(idleSteps(animation, HOME_TAB_ICON), HOME_TAB_ICON).keyframes.reduce(
      (sum, { ms }) => sum + ms,
      0
    )
  )
)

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

  it('goes blank when its process is killed', () => {
    renderFavicon(gulagSort)
    act(() => killProcess(ProcessName.favicon))
    advance(IDLE_REST_MS + LONGEST_IDLE_MS)
    expect(new Set(hrefs())).toEqual(new Set(['data:,']))
    act(restartProcesses)
  })

  it('plays the switch flipping on, then types the path back, when Fun mode turns on', () => {
    renderFavicon()
    expect(lastDrawn).toBeNull()
    const { keyframes } = compile(toggleSteps(true, HOME_TAB_ICON), HOME_TAB_ICON)
    const lastSwitch = keyframes.map(({ frame }) => Boolean(frame.toggle)).lastIndexOf(true)
    const untilLastSwitch = keyframes.slice(0, lastSwitch).reduce((sum, { ms }) => sum + ms, 0)
    const total = keyframes.reduce((sum, { ms }) => sum + ms, 0)

    act(() => setFunMode(true))
    advance(untilLastSwitch)
    expect(lastDrawn?.toggle?.knob).toBe(1)
    advance(total - untilLastSwitch)
    expect(lastDrawn?.toggle).toBeUndefined()
    expect(hrefs()).toEqual(STATIC_HREFS)
  })

  it('plays nothing for a mode flip under reduced motion', () => {
    setReducedMotion(true)
    renderFavicon()
    act(() => setFunMode(true))
    advance(1000)
    expect(lastDrawn).toBeNull()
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

  it('types at the normal speed outside Chrome', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(FIREFOX_UA)
    const { result } = renderFavicon()
    act(() => result.current(gulagSort))
    advance(CHAR_MS)
    expect(shown()).toBe(HOME_TAB_ICON.slice(0, -2))
  })

  it('in Chrome, holds each typed frame for the Chrome minimum', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(CHROME_UA)
    const { result } = renderFavicon()
    act(() => result.current(gulagSort))
    advance(CHAR_MS)
    expect(shown()).toBe(HOME_TAB_ICON.slice(0, -1))
    advance(CHROME_MIN_FRAME_MS - CHAR_MS)
    expect(shown()).toBe(HOME_TAB_ICON.slice(0, -2))
  })

  it('plays an idle animation after the rest, then goes back to the static files', () => {
    renderFavicon()
    advance(IDLE_REST_MS)
    expect(hrefs()).not.toEqual(STATIC_HREFS)
    advance(LONGEST_IDLE_MS)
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
