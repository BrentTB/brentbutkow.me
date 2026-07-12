import { describe, it, expect } from 'vitest'
import { NEUTRAL_INTENTS, sanitizeIntents } from './intents'
import { ARENA_RULES } from '../data'
import { Gadget } from '../bots/bot-controller'

describe('sanitizeIntents', () => {
  it('maps missing/empty intents to neutral', () => {
    expect(sanitizeIntents(undefined, Gadget.none)).toEqual(NEUTRAL_INTENTS)
    expect(sanitizeIntents(null, Gadget.none)).toEqual(NEUTRAL_INTENTS)
    expect(sanitizeIntents({}, Gadget.dash)).toEqual(NEUTRAL_INTENTS)
  })

  it('zeroes NaN, Infinity, and non-number fields', () => {
    const out = sanitizeIntents(
      {
        throttle: NaN,
        turn: Infinity,
        gunTurn: -Infinity,
        fire: NaN,
        dash: NaN,
        dropMine: Infinity,
        say: 42 as unknown as string,
      },
      Gadget.dash
    )
    expect(out).toEqual(NEUTRAL_INTENTS)
  })

  it('clamps drive fields to [-1, 1]', () => {
    const out = sanitizeIntents({ throttle: 5, turn: -5, gunTurn: 1.0001 }, Gadget.none)
    expect(out.throttle).toBe(1)
    expect(out.turn).toBe(-1)
    expect(out.gunTurn).toBe(1)
  })

  it('clamps positive fire into the legal power band and treats ≤0 as hold', () => {
    expect(sanitizeIntents({ fire: 0.01 }, Gadget.none).fire).toBe(ARENA_RULES.minFirePower)
    expect(sanitizeIntents({ fire: 99 }, Gadget.none).fire).toBe(ARENA_RULES.maxFirePower)
    expect(sanitizeIntents({ fire: 1.5 }, Gadget.none).fire).toBe(1.5)
    expect(sanitizeIntents({ fire: 0 }, Gadget.none).fire).toBe(0)
    expect(sanitizeIntents({ fire: -2 }, Gadget.none).fire).toBe(0)
  })

  it('caps say length and drops empty/non-string say', () => {
    const long = 'x'.repeat(ARENA_RULES.maxSayLength + 20)
    expect(sanitizeIntents({ say: long }, Gadget.none).say).toHaveLength(ARENA_RULES.maxSayLength)
    expect(sanitizeIntents({ say: '' }, Gadget.none).say).toBeNull()
    expect(sanitizeIntents({ say: 'gg' }, Gadget.none).say).toBe('gg')
  })

  describe('gadget gating', () => {
    it('grants dash only under the dash loadout', () => {
      expect(sanitizeIntents({ dash: 1 }, Gadget.dash).dash).toBe(1)
      expect(sanitizeIntents({ dash: 1 }, Gadget.mines).dash).toBe(0)
      expect(sanitizeIntents({ dash: 1 }, Gadget.none).dash).toBe(0)
    })

    it('grants dropMine only under the mines loadout', () => {
      expect(sanitizeIntents({ dropMine: 1 }, Gadget.mines).dropMine).toBe(1)
      expect(sanitizeIntents({ dropMine: 1 }, Gadget.dash).dropMine).toBe(0)
      expect(sanitizeIntents({ dropMine: 1 }, Gadget.none).dropMine).toBe(0)
    })

    it('normalizes any positive granted flag to exactly 1, non-positive to 0', () => {
      expect(sanitizeIntents({ dash: 0.2 }, Gadget.dash).dash).toBe(1)
      expect(sanitizeIntents({ dash: 5 }, Gadget.dash).dash).toBe(1)
      expect(sanitizeIntents({ dash: 0 }, Gadget.dash).dash).toBe(0)
      expect(sanitizeIntents({ dash: -1 }, Gadget.dash).dash).toBe(0)
    })
  })
})
