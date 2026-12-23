import { describe, expect, it } from 'vitest'
import {
  ARROW_CODES,
  Cheat,
  cheatAtEndOf,
  cheatForCode,
  cheatIds,
  cheats,
  codeCharacter,
  endsWithArrowCode,
} from './cheat-codes'

describe('cheat codes', () => {
  it('no code contains another, so each can always be typed in full', () => {
    const codes = [...cheatIds.map((id) => cheats[id].code), ...ARROW_CODES]
    for (const code of codes) {
      expect(codes.filter((other) => other !== code && code.includes(other))).toEqual([])
    }
  })

  it('spells every code out of single typed characters', () => {
    for (const id of cheatIds) {
      const typed = [...cheats[id].code.toLowerCase()].map(codeCharacter).join('')
      expect(typed).toBe(cheats[id].code)
    }
  })

  it('maps arrows and skips keys that are in no code', () => {
    expect(codeCharacter('ArrowUp')).toBe('↑')
    expect(codeCharacter('Shift')).toBeNull()
  })

  it('finds a code at the end of the trail, whatever came before', () => {
    expect(cheatAtEndOf(`XYZ${cheats[Cheat.hesoyam].code}`, true)).toBe(Cheat.hesoyam)
    expect(cheatAtEndOf(`${cheats[Cheat.hesoyam].code}X`, true)).toBeNull()
  })

  it('takes both arrow orders', () => {
    expect(ARROW_CODES.every((code) => endsWithArrowCode(`A${code}`))).toBe(true)
    expect(endsWithArrowCode('↑↑↓↓')).toBe(false)
  })

  it('matches a whole line in any case, and nothing longer', () => {
    expect(cheatForCode(' hesoyam ', false)).toBe(Cheat.hesoyam)
    expect(cheatForCode('hesoyam please', false)).toBeNull()
  })

  it('ignores a cheat in Professional mode once its switch is off', () => {
    const config = cheats[Cheat.hesoyam]
    const original = config.allowedInProfessional
    config.allowedInProfessional = false
    try {
      expect(cheatForCode(config.code, false)).toBeNull()
      expect(cheatAtEndOf(config.code, false)).toBeNull()
      expect(cheatForCode(config.code, true)).toBe(Cheat.hesoyam)
    } finally {
      config.allowedInProfessional = original
    }
  })
})
