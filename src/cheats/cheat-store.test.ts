import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getProgress, VisitorAchievement } from '../achievements/visitor-achievements'
import { Cheat, cheatIds, cheats } from './cheat-codes'
import { INITIAL_CHEAT_STATE } from './cheat-state'
import {
  activateCheat,
  activateRandomCheat,
  getCheatState,
  subscribeToCheats,
  updateCheatState,
} from './cheat-store'

describe('cheat store', () => {
  beforeEach(() => {
    localStorage.clear()
    updateCheatState(() => INITIAL_CHEAT_STATE)
  })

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
})
