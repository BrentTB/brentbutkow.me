import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, useNavigate, NavigateFunction } from 'react-router-dom'
import { FunModeProvider } from '../contexts/FunModeProvider'
import {
  getProgress,
  NIGHT_OWL_HOURS,
  VisitorAchievement,
} from '../achievements/visitor-achievements'
import { routes } from './routes.config'
import { routePaths } from './routes.paths'
import { Router } from './Router'

vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

afterEach(() => {
  cleanup()
  localStorage.clear()
})

let navigate: NavigateFunction
function NavigateGrabber() {
  navigate = useNavigate()
  return null
}

describe('Router — visitor trophies', () => {
  it('unlocks every-page once home and every navbar tab have been visited', async () => {
    render(
      <MemoryRouter initialEntries={[routePaths.home]}>
        <FunModeProvider>
          <NavigateGrabber />
          <Router />
        </FunModeProvider>
      </MemoryRouter>
    )
    const tabs = routes.filter((route) => !route.dontShowInNavbar).map((route) => route.path)
    for (const path of tabs.slice(0, -1)) await act(async () => navigate(path))
    expect(getProgress().unlocked).not.toContain(VisitorAchievement.everyPage)

    await act(async () => navigate(tabs[tabs.length - 1]))
    expect(getProgress().unlocked).toContain(VisitorAchievement.everyPage)
  })

  it('unlocks the 404 trophy on an unknown path', async () => {
    render(
      <MemoryRouter initialEntries={['/definitely-not-a-page']}>
        <FunModeProvider>
          <Router />
        </FunModeProvider>
      </MemoryRouter>
    )
    await act(async () => {})
    expect(getProgress().unlocked).toContain(VisitorAchievement.foundTheVoid)
  })
})

describe('Router — night owl trophy', () => {
  afterEach(() => vi.useRealTimers())

  const renderAt = (hour: number) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 1, hour, 30))
    render(
      <MemoryRouter initialEntries={[routePaths.home]}>
        <FunModeProvider>
          <Router />
        </FunModeProvider>
      </MemoryRouter>
    )
  }

  it('unlocks for a visit inside the late-night hours', () => {
    renderAt(NIGHT_OWL_HOURS.from)
    expect(getProgress().unlocked).toContain(VisitorAchievement.nightOwl)
  })

  it('stays locked for a daytime visit', () => {
    renderAt(NIGHT_OWL_HOURS.to)
    expect(getProgress().unlocked).not.toContain(VisitorAchievement.nightOwl)
  })
})
