import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useFunMode } from './useFunMode'
import { FunModeProvider } from './FunModeProvider'
import { getProgress, VisitorAchievement } from '../achievements/visitor-achievements'
import { FUN_MODE_CLASS } from '../modes/fun-mode'

describe('useFunMode', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('fun-mode')
  })

  it('guards against use outside a FunModeProvider', () => {
    // Catch the throw inside render so React never reports an uncaught error (keeps output clean).
    const { result } = renderHook(() => {
      try {
        useFunMode()
        return null
      } catch (error) {
        return (error as Error).message
      }
    })
    expect(result.current).toMatch(/must be used within a FunModeProvider/)
  })

  it('exposes the flag and lets it be toggled inside the provider', () => {
    const { result } = renderHook(() => useFunMode(), { wrapper: FunModeProvider })

    expect(result.current.isFunMode).toBe(false)

    act(() => result.current.setIsFunMode(true))
    expect(result.current.isFunMode).toBe(true)
    expect(document.documentElement.classList.contains('fun-mode')).toBe(true)
  })

  it('counts each flip toward the toggle trophy, but not the initial mount', () => {
    const { result } = renderHook(() => useFunMode(), { wrapper: FunModeProvider })
    expect(getProgress().toggles).toBe(0)

    act(() => result.current.setIsFunMode(true))
    act(() => result.current.setIsFunMode(false))
    expect(getProgress().toggles).toBe(2)
  })
})

describe('FunModeProvider — the journey begins trophy', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('fun-mode')
  })

  it('unlocks when Fun mode turns on', () => {
    const { result } = renderHook(() => useFunMode(), { wrapper: FunModeProvider })
    expect(getProgress().unlocked).not.toContain(VisitorAchievement.journeyBegins)

    act(() => result.current.setIsFunMode(true))
    expect(getProgress().unlocked).toContain(VisitorAchievement.journeyBegins)
  })

  it('unlocks for a visitor who arrives with Fun mode already on', () => {
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    renderHook(() => useFunMode(), { wrapper: FunModeProvider })
    expect(getProgress().unlocked).toContain(VisitorAchievement.journeyBegins)
  })
})
