import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, useNavigate, NavigateFunction } from 'react-router-dom'
import { FunModeProvider } from '../contexts/FunModeProvider'
import {
  getProgress,
  NIGHT_OWL_HOURS,
  STORAGE_KEY,
  VisitorAchievement,
} from '../achievements/visitor-achievements'
import { browsableRoutePaths } from './routes.meta'
import { routePaths } from './routes.paths'
import { Router } from './Router'
import { TillSlip } from '../tillSlip/TillSlip'
import { clearVisit, pagesThisVisit } from '../tillSlip/visit'
import { FUN_MODE_CLASS } from '../modes/fun-mode'
import { funStuffSubRoutes } from '../pages/FunStuff/data'

vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

afterEach(() => {
  cleanup()
  localStorage.clear()
  clearVisit()
})

let navigate: NavigateFunction
function NavigateGrabber() {
  navigate = useNavigate()
  return null
}

describe('Router — visitor trophies', () => {
  it('unlocks every-page only once the pages under Fun Stuff have been visited too', async () => {
    const last = `${routePaths.funStuff}${funStuffSubRoutes.gulagSort}`
    const seen = browsableRoutePaths.filter((path) => path !== last && path !== routePaths.contact)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ visited: seen }))
    render(
      <MemoryRouter initialEntries={[routePaths.contact]}>
        <FunModeProvider>
          <NavigateGrabber />
          <Router />
        </FunModeProvider>
      </MemoryRouter>
    )
    expect(getProgress().visited).toContain(routePaths.contact)
    expect(getProgress().unlocked).not.toContain(VisitorAchievement.everyPage)

    await act(async () => navigate(last))
    await vi.waitFor(() => expect(getProgress().unlocked).toContain(VisitorAchievement.everyPage))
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

it('prints a page under Fun Stuff on the till slip of the visit', async () => {
  localStorage.setItem(FUN_MODE_CLASS, 'true')
  render(
    <MemoryRouter initialEntries={[routePaths.home]}>
      <FunModeProvider>
        <NavigateGrabber />
        <Router />
        <TillSlip />
      </FunModeProvider>
    </MemoryRouter>
  )
  const asciiArt = `${routePaths.funStuff}${funStuffSubRoutes.asciiArt}`
  await act(async () => navigate(asciiArt))
  await vi.waitFor(() => expect(pagesThisVisit()).toContain(asciiArt))
  window.dispatchEvent(new Event('beforeprint'))
  const slip = document.querySelector('[data-till-slip]')?.textContent
  expect(slip).toMatch(/^~ +R0\.00$/m)
  expect(slip).toMatch(new RegExp(`^~${asciiArt} +R0\\.00$`, 'm'))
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
