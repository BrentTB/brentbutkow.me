import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useVisitorAchievements } from './useVisitorAchievements'
import { unlock, VisitorAchievement } from './visitor-achievements'

afterEach(() => localStorage.clear())

describe('useVisitorAchievements', () => {
  it('re-renders with new unlocks', () => {
    const { result } = renderHook(() => useVisitorAchievements())
    expect(result.current.unlocked).toEqual([])
    act(() => unlock(VisitorAchievement.beatComputer))
    expect(result.current.unlocked).toEqual([VisitorAchievement.beatComputer])
  })
})
