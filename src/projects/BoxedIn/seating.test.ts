import { describe, expect, it } from 'vitest'
import { Personality } from './engine/bots'
import { createGame } from './engine/game'
import {
  DEFAULT_SEATING,
  Sitter,
  countPeople,
  isBot,
  nextPerson,
  withPeople,
  withSitter,
} from './seating'

const { person, sprawler, blocker, stacker } = Sitter

describe('the table', () => {
  it('starts with one person and one bot of each personality', () => {
    expect(countPeople(DEFAULT_SEATING)).toBe(1)
    expect(new Set(DEFAULT_SEATING.filter(isBot))).toEqual(new Set(Object.values(Personality)))
  })

  it('adds people in seat order and takes them away from the end', () => {
    const three = withPeople(DEFAULT_SEATING, 3)
    expect(three).toEqual([person, person, person, stacker])
    expect(withPeople(three, 1)).toEqual([person, blocker, sprawler, stacker])
    expect(withPeople(DEFAULT_SEATING, 4)).toEqual([person, person, person, person])
  })

  it('leaves everyone already seated where they are, friends opposite included', () => {
    const opposite = withSitter(DEFAULT_SEATING, 2, person)
    expect(withPeople(opposite, 2)).toEqual(opposite)
    expect(withPeople(opposite, 3)).toEqual([person, person, person, stacker])
  })
})

describe('nextPerson', () => {
  it('is whoever is on turn, or the next person round', () => {
    const seating = withSitter(DEFAULT_SEATING, 2, person)
    expect(nextPerson(createGame(), seating)).toBe(0)
    const later = { ...createGame(), moves: [0] }
    expect(nextPerson(later, seating)).toBe(2)
  })

  it('skips people who are out, unless they all are', () => {
    const seating = withSitter(DEFAULT_SEATING, 2, person)
    const game = createGame()
    expect(nextPerson({ ...game, out: [true, false, false, false] }, seating)).toBe(2)
    expect(nextPerson({ ...game, out: [true, true, true, true] }, seating)).toBe(0)
  })
})
