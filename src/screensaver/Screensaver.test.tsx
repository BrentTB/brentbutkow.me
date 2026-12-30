import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getProgress, VisitorAchievement } from '../achievements/visitor-achievements'
import { FunModeProvider } from '../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../modes/fun-mode'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { routePaths } from '../routes/routes.paths'
import { CORNER_WINDOW_MS } from './bounce'
import { Screensaver } from './Screensaver'
import { isScreensaverRunning, startScreensaver, stopScreensaver } from './screensaver-store'
import { MOUSE_SLACK_PX } from './useDismissOnInput'
import { IDLE_MS } from './useIdleStart'

const onPageClick = vi.fn()
const onPageKey = vi.fn()

function show(path: string = routePaths.home) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <FunModeProvider>
        <button onClick={onPageClick}>page</button>
        <Screensaver />
      </FunModeProvider>
    </MemoryRouter>
  )
}

const waitIdle = () => act(() => vi.advanceTimersByTime(IDLE_MS))

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.setItem(FUN_MODE_CLASS, 'true')
  window.addEventListener('keydown', onPageKey)
})
afterEach(() => {
  cleanup()
  act(stopScreensaver)
  window.removeEventListener('keydown', onPageKey)
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  localStorage.clear()
})

describe('when it starts', () => {
  it('starts on an idle Fun-mode page', () => {
    show()
    waitIdle()
    expect(isScreensaverRunning()).toBe(true)
  })

  it('never starts by itself in Professional mode', () => {
    localStorage.clear()
    show()
    waitIdle()
    expect(isScreensaverRunning()).toBe(false)
  })

  it('never starts by itself on a page people watch', () => {
    show(`${routePaths.funStuff}${funStuffSubRoutes.gulagSort}`)
    waitIdle()
    expect(isScreensaverRunning()).toBe(false)
  })

  it('never starts by itself under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    show()
    waitIdle()
    expect(isScreensaverRunning()).toBe(false)
  })
})

describe('waking up', () => {
  it('stops on a click, without pressing what is under it', () => {
    const { getByRole } = show()
    act(startScreensaver)
    fireEvent.click(getByRole('button', { hidden: true }))
    expect(isScreensaverRunning()).toBe(false)
    expect(onPageClick).not.toHaveBeenCalled()
  })

  it('stops on a key, which the page never sees, but not on the held key that started it', () => {
    show()
    act(startScreensaver)
    fireEvent.keyDown(window, { key: 'Enter', repeat: true })
    expect(isScreensaverRunning()).toBe(true)
    onPageKey.mockClear()
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(isScreensaverRunning()).toBe(false)
    expect(onPageKey).not.toHaveBeenCalled()
  })

  it('ignores a bumped mouse, and stops on a real movement', () => {
    show()
    act(startScreensaver)
    const moveTo = (clientX: number) =>
      act(() => {
        window.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY: 0 }))
      })
    moveTo(100)
    moveTo(100 + MOUSE_SLACK_PX)
    expect(isScreensaverRunning()).toBe(true)
    moveTo(101 + MOUSE_SLACK_PX)
    expect(isScreensaverRunning()).toBe(false)
  })
})

it('earns the trophy at the corner hit, not before', () => {
  show()
  act(startScreensaver)
  act(() => vi.advanceTimersByTime(CORNER_WINDOW_MS.from - 100))
  expect(getProgress().unlocked).not.toContain(VisitorAchievement.sawCornerHit)
  act(() => vi.advanceTimersByTime(CORNER_WINDOW_MS.to))
  expect(getProgress().unlocked).toContain(VisitorAchievement.sawCornerHit)
})
