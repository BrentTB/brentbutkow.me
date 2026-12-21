import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { routePaths } from '../../routes/routes.paths'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../../modes/fun-mode'
import { visitorAchievementCopy } from '../../achievements/data'
import {
  getProgress,
  markAnnounced,
  trophyFromLinkState,
  unlock,
  VisitorAchievement,
} from '../../achievements/visitor-achievements'
import { AchievementToast, TOAST_EXIT_MS, TOAST_VISIBLE_MS } from './AchievementToast'
import styles from './AchievementToast.module.scss'

function LocationProbe() {
  const { pathname, state } = useLocation()
  return (
    <>
      <span data-testid="path">{pathname}</span>
      <span data-testid="trophy">{trophyFromLinkState(state) ?? ''}</span>
    </>
  )
}

/** Fun mode on, with its own first-time trophy already shown, so only the test's unlocks queue. */
function startInFunMode() {
  localStorage.setItem(FUN_MODE_CLASS, 'true')
  unlock(VisitorAchievement.journeyBegins)
  markAnnounced(VisitorAchievement.journeyBegins)
}

const renderToast = () =>
  render(
    <MemoryRouter initialEntries={[routePaths.home]}>
      <FunModeProvider>
        <AchievementToast />
        <LocationProbe />
      </FunModeProvider>
    </MemoryRouter>
  )

describe('AchievementToast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    localStorage.clear()
  })

  it('shows queued unlocks one at a time in Fun mode, marking each announced', () => {
    startInFunMode()
    unlock(VisitorAchievement.usedTerminal)
    unlock(VisitorAchievement.foundTheVoid)
    renderToast()

    const first = visitorAchievementCopy[VisitorAchievement.usedTerminal].title
    const second = visitorAchievementCopy[VisitorAchievement.foundTheVoid].title
    expect(screen.getByRole('status').textContent).toContain(first)

    act(() => vi.advanceTimersByTime(TOAST_VISIBLE_MS + TOAST_EXIT_MS))
    expect(getProgress().unannounced).toEqual([VisitorAchievement.foundTheVoid])
    expect(screen.getByRole('status').textContent).toContain(second)
    // The next toast enters fresh rather than inheriting the previous one's exit.
    expect(screen.getByRole('status').firstElementChild?.className).not.toContain(styles.leaving)

    act(() => vi.advanceTimersByTime(TOAST_VISIBLE_MS + TOAST_EXIT_MS))
    expect(getProgress().unannounced).toEqual([])
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('opens the Achievements page with its trophy picked, and dismisses itself when clicked', () => {
    startInFunMode()
    unlock(VisitorAchievement.usedTerminal)
    renderToast()
    fireEvent.click(screen.getByRole('link'))
    expect(screen.getByTestId('path').textContent).toBe(routePaths.achievements)
    expect(screen.getByTestId('trophy').textContent).toBe(VisitorAchievement.usedTerminal)
    expect(getProgress().unannounced).toEqual([])
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('stays silent in Professional mode and keeps the unlock queued for later', () => {
    unlock(VisitorAchievement.usedTerminal)
    renderToast()
    expect(screen.getByRole('status').textContent).toBe('')
    act(() => vi.advanceTimersByTime(TOAST_VISIBLE_MS + TOAST_EXIT_MS))
    expect(getProgress().unannounced).toEqual([VisitorAchievement.usedTerminal])
  })
})
