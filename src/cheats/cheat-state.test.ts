import { describe, expect, it } from 'vitest'
import { Cheat } from './cheat-codes'
import {
  applyCheat,
  CASH_PER_CHEAT,
  CHEAT_ARMOUR,
  FULL_STAT,
  HEAT_STARS,
  INITIAL_CHEAT_STATE,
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

  it('never loses a star it does not have', () => {
    expect(loseStar(INITIAL_CHEAT_STATE).stars).toBe(0)
  })
})
