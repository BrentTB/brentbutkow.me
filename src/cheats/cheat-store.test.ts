import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getProgress, VisitorAchievement } from '../achievements/visitor-achievements'
import { Cheat, cheatIds, cheats } from './cheat-codes'
import { INITIAL_CHEAT_STATE, isCheatOn } from './cheat-state'
import {
  activateCheat,
  activateRandomCheat,
  getCheatState,
  subscribeToCheats,
  updateCheatState,
  useCheatState,
} from './cheat-store'

describe('cheat store', () => {
  beforeEach(() => {
    localStorage.clear()
    updateCheatState(() => INITIAL_CHEAT_STATE)
  })

  afterEach(cleanup)

  it('applies the cheat, tells subscribers and unlocks the trophy', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToCheats(listener)
    activateCheat(Cheat.bringItOn)
    expect(getCheatState().notice).toBe(Cheat.bringItOn)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(getProgress().unlocked).toContain(VisitorAchievement.usedCheat)
    unsubscribe()
    activateCheat(Cheat.aezakmi)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('the arrow code goes through its whole pool before repeating', () => {
    const pool = cheatIds.filter((id) => cheats[id].inArrowPool)
    const seen = pool.map(() => {
      activateRandomCheat(true)
      return getCheatState().notice
    })
    expect(new Set(seen)).toEqual(new Set(pool))
  })

  it('the arrow code never switches a cheat off', () => {
    activateCheat(Cheat.rocketman)
    for (let i = 0; i < cheatIds.length * 2; i++) activateRandomCheat(true)
    expect(isCheatOn(getCheatState(), Cheat.rocketman)).toBe(true)
  })

  it('useCheatState follows the store', () => {
    const { result } = renderHook(() => useCheatState())
    expect(result.current).toBe(INITIAL_CHEAT_STATE)
    act(() => activateCheat(Cheat.bigBang))
    expect(result.current).toBe(getCheatState())
    expect(result.current.notice).toBe(Cheat.bigBang)
  })
})
