import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { routePaths } from '../../routes/routes.paths'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { useFunMode } from '../../contexts/useFunMode'
import { FUN_MODE_CLASS } from '../../modes/fun-mode'
import { visitorAchievementCopy } from '../../achievements/data'
import {
  getProgress,
  markAnnounced,
  trophyFromLinkState,
  unlock,
  VisitorAchievement,
} from '../../achievements/visitor-achievements'
import {
  AchievementToast,
  TOAST_EXIT_MS,
  TOAST_SEEN_MS,
  TOAST_VISIBLE_MS,
} from './AchievementToast'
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

function ModeFlip() {
  const { isFunMode, setIsFunMode } = useFunMode()
  return <button onClick={() => setIsFunMode(!isFunMode)}>flip</button>
}

const flipMode = () => fireEvent.click(screen.getByRole('button', { name: 'flip' }))

/** Fun mode on, with its own first-time trophy already shown, so only the test's unlocks queue. */
function startInFunMode() {
  localStorage.setItem(FUN_MODE_CLASS, 'true')
  unlock(VisitorAchievement.journeyBegins)
  markAnnounced(VisitorAchievement.journeyBegins)
}

const setTabHidden = (hidden: boolean) =>
  act(() => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden)
    document.dispatchEvent(new Event('visibilitychange'))
  })

const renderToast = () =>
  render(
    <MemoryRouter initialEntries={[routePaths.home]}>
      <FunModeProvider>
        <AchievementToast />
        <LocationProbe />
        <ModeFlip />
      </FunModeProvider>
    </MemoryRouter>
  )

describe('AchievementToast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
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

  it('does not replay a toast already seen when Fun mode is flipped off and on', () => {
    startInFunMode()
    unlock(VisitorAchievement.usedTerminal)
    renderToast()
    act(() => vi.advanceTimersByTime(TOAST_SEEN_MS))
    flipMode()
    expect(getProgress().unannounced).toEqual([])
    flipMode()
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('shows a toast again when Fun mode was left before it could be seen', () => {
    startInFunMode()
    unlock(VisitorAchievement.usedTerminal)
    renderToast()
    act(() => vi.advanceTimersByTime(TOAST_SEEN_MS - 1))
    flipMode()
    expect(screen.getByRole('status').textContent).toBe('')
    flipMode()
    expect(screen.getByRole('status').textContent).toContain(
      visitorAchievementCopy[VisitorAchievement.usedTerminal].title
    )
  })

  it('leaves an unlock queued while its tab is hidden, for the tab on screen to show', () => {
    startInFunMode()
    unlock(VisitorAchievement.usedTerminal)
    renderToast()
    setTabHidden(true)
    act(() => vi.advanceTimersByTime(TOAST_VISIBLE_MS + TOAST_EXIT_MS))
    expect(getProgress().unannounced).toEqual([VisitorAchievement.usedTerminal])
    setTabHidden(false)
    expect(screen.getByRole('status').textContent).toContain(
      visitorAchievementCopy[VisitorAchievement.usedTerminal].title
    )
  })

  it('gives a repeat of the same trophy a full showing, not the tail of its last exit', () => {
    startInFunMode()
    unlock(VisitorAchievement.usedTerminal)
    renderToast()
    act(() => vi.advanceTimersByTime(TOAST_VISIBLE_MS + TOAST_EXIT_MS))
    act(() => {
      localStorage.clear()
      startInFunMode()
      unlock(VisitorAchievement.usedTerminal)
    })
    const toast = screen.getByRole('link')
    expect(toast.className).not.toContain(styles.leaving)
    act(() => vi.advanceTimersByTime(TOAST_VISIBLE_MS))
    expect(toast.className).toContain(styles.leaving)
  })
})
