import { describe, expect, it } from 'vitest'
import { Cheat } from './cheat-codes'
import {
  applyCheat,
  CASH_PER_CHEAT,
  CHEAT_ARMOUR,
  FULL_STAT,
  HEAT_STARS,
  INITIAL_CHEAT_STATE,
  isCheatOn,
  isCheatSwitchedOff,
  loseStar,
  MAX_MONEY,
  MAX_STARS,
} from './cheat-state'

const run = (...ids: Cheat[]) => ids.reduce(applyCheat, INITIAL_CHEAT_STATE)

describe('applyCheat', () => {
  it('HESOYAM fills health, tops up armour and adds cash every time', () => {
    const state = run(Cheat.hesoyam, Cheat.hesoyam)
    expect(state).toMatchObject({
      health: FULL_STAT,
      armour: CHEAT_ARMOUR,
      money: CASH_PER_CHEAT * 2,
      hudVisible: true,
      notice: Cheat.hesoyam,
      activations: 2,
    })
  })

  it('caps the money at what the counter can show', () => {
    const rich = { ...INITIAL_CHEAT_STATE, money: MAX_MONEY - 1 }
    expect(applyCheat(rich, Cheat.hesoyam).money).toBe(MAX_MONEY)
  })

  it('TURNUPTHEHEAT adds stars up to the maximum', () => {
    expect(run(Cheat.turnUpTheHeat).stars).toBe(HEAT_STARS)
    expect(run(Cheat.bringItOn, Cheat.turnUpTheHeat).stars).toBe(MAX_STARS)
  })

  it('AEZAKMI clears the stars and keeps the money', () => {
    const state = run(Cheat.hesoyam, Cheat.bringItOn, Cheat.aezakmi)
    expect(state.stars).toBe(0)
    expect(state.money).toBe(CASH_PER_CHEAT)
  })

  it.each([Cheat.rocketman, Cheat.bubbleCars])('%s stays on until it is typed again', (cheat) => {
    expect(isCheatOn(INITIAL_CHEAT_STATE, cheat)).toBe(false)
    expect(isCheatOn(run(cheat), cheat)).toBe(true)
    expect(isCheatSwitchedOff(run(cheat), cheat)).toBe(false)
    expect(isCheatOn(run(cheat, cheat), cheat)).toBe(false)
    expect(isCheatSwitchedOff(run(cheat, cheat), cheat)).toBe(true)
  })

  it('BIGBANG counts every blast and is never something to switch off', () => {
    const state = run(Cheat.bigBang, Cheat.bigBang)
    expect(state.bigBangs).toBe(2)
    expect(isCheatOn(state, Cheat.bigBang)).toBe(false)
    expect(isCheatSwitchedOff(state, Cheat.bigBang)).toBe(false)
  })

  it('never loses a star it does not have', () => {
    expect(loseStar(INITIAL_CHEAT_STATE).stars).toBe(0)
  })
})
