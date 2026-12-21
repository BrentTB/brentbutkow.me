import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getProgress,
  isNightOwlHour,
  NIGHT_OWL_HOURS,
  trophyFromLinkState,
  trophyLinkState,
  MAX_PATH_LENGTH,
  MAX_VISITED,
  markAnnounced,
  parseProgress,
  recordPageVisit,
  recordToggle,
  STORAGE_KEY,
  subscribe,
  TOGGLES_TO_UNLOCK,
  unlock,
  VisitorAchievement,
} from './visitor-achievements'

afterEach(() => localStorage.clear())

describe('parseProgress — untrusted storage', () => {
  it('returns empty progress for missing, broken or non-object JSON', () => {
    for (const raw of [null, '', '{', 'null', '42', '"x"']) {
      expect(parseProgress(raw)).toEqual({ unlocked: [], unannounced: [], visited: [], toggles: 0 })
    }
  })

  it('drops unknown ids, duplicates and unannounced entries that were never unlocked', () => {
    const progress = parseProgress(
      JSON.stringify({
        unlocked: [VisitorAchievement.usedTerminal, 'hacked', VisitorAchievement.usedTerminal, 7],
        unannounced: [VisitorAchievement.usedTerminal, VisitorAchievement.beatComputer],
        visited: ['/', '/', 5, 'x'.repeat(MAX_PATH_LENGTH + 1)],
        toggles: 9999,
      })
    )
    expect(progress).toEqual({
      unlocked: [VisitorAchievement.usedTerminal],
      unannounced: [VisitorAchievement.usedTerminal],
      visited: ['/'],
      toggles: TOGGLES_TO_UNLOCK,
    })
  })

  it(`keeps at most ${MAX_VISITED} visited paths`, () => {
    const visited = Array.from({ length: MAX_VISITED + 10 }, (_, i) => `/${i}`)
    expect(parseProgress(JSON.stringify({ visited })).visited).toHaveLength(MAX_VISITED)
  })

  it('picks up changes another tab writes', () => {
    const listener = vi.fn()
    const unsubscribe = subscribe(listener)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ unlocked: [VisitorAchievement.indecisive] }))
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
    unsubscribe()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(getProgress().unlocked).toEqual([VisitorAchievement.indecisive])
  })

  it('treats a non-numeric toggle count as zero', () => {
    expect(parseProgress(JSON.stringify({ toggles: 'lots' })).toggles).toBe(0)
  })
})

describe('unlock', () => {
  it('persists the unlock, queues its toast and notifies subscribers once', () => {
    const listener = vi.fn()
    const unsubscribe = subscribe(listener)
    unlock(VisitorAchievement.foundTheVoid)
    unlock(VisitorAchievement.foundTheVoid)
    unsubscribe()

    expect(listener).toHaveBeenCalledTimes(1)
    expect(getProgress().unlocked).toEqual([VisitorAchievement.foundTheVoid])
    expect(getProgress().unannounced).toEqual([VisitorAchievement.foundTheVoid])
    expect(parseProgress(localStorage.getItem(STORAGE_KEY)).unlocked).toEqual([
      VisitorAchievement.foundTheVoid,
    ])
  })

  it('markAnnounced clears the queued toast but keeps the unlock', () => {
    unlock(VisitorAchievement.usedTerminal)
    markAnnounced(VisitorAchievement.usedTerminal)
    expect(getProgress().unannounced).toEqual([])
    expect(getProgress().unlocked).toEqual([VisitorAchievement.usedTerminal])
  })

  it('returns the same snapshot object until something changes', () => {
    expect(getProgress()).toBe(getProgress())
  })
})

describe('recordPageVisit', () => {
  const tour = ['/', '/projects', '/contact']

  it('unlocks everyPage only once every required page is seen', () => {
    recordPageVisit('/', tour)
    recordPageVisit('/projects', tour)
    recordPageVisit('/admin', tour)
    expect(getProgress().unlocked).toEqual([])
    expect(getProgress().visited).toEqual(['/', '/projects'])

    recordPageVisit('/contact', tour)
    expect(getProgress().unlocked).toEqual([VisitorAchievement.everyPage])
  })
})

describe('recordToggle', () => {
  it(`unlocks indecisive on flip number ${TOGGLES_TO_UNLOCK}, not before`, () => {
    for (let i = 1; i < TOGGLES_TO_UNLOCK; i++) recordToggle()
    expect(getProgress().unlocked).toEqual([])
    recordToggle()
    expect(getProgress().unlocked).toEqual([VisitorAchievement.indecisive])
  })
})

describe('completionist', () => {
  const earnable = Object.values(VisitorAchievement).filter(
    (id) => id !== VisitorAchievement.completionist
  )

  it('unlocks, and queues its toast last, once every other trophy is unlocked', () => {
    earnable.slice(0, -1).forEach(unlock)
    expect(getProgress().unlocked).not.toContain(VisitorAchievement.completionist)

    unlock(earnable[earnable.length - 1])
    expect(getProgress().unlocked).toContain(VisitorAchievement.completionist)
    expect(getProgress().unannounced.at(-1)).toBe(VisitorAchievement.completionist)
  })
})

describe('isNightOwlHour', () => {
  it('counts the hours from NIGHT_OWL_HOURS.from up to, not including, NIGHT_OWL_HOURS.to', () => {
    expect(isNightOwlHour(NIGHT_OWL_HOURS.from)).toBe(true)
    expect(isNightOwlHour(NIGHT_OWL_HOURS.to - 1)).toBe(true)
    expect(isNightOwlHour(NIGHT_OWL_HOURS.to)).toBe(false)
    expect(isNightOwlHour(23)).toBe(false)
  })
})

describe('trophy link state — untrusted router state', () => {
  it('round-trips a trophy id', () => {
    const id = VisitorAchievement.openedRecall
    expect(trophyFromLinkState(trophyLinkState(id))).toBe(id)
  })

  it('ignores missing, malformed or unknown state', () => {
    for (const state of [null, undefined, 'x', 7, {}, { trophy: 'hacked' }, { trophy: 3 }]) {
      expect(trophyFromLinkState(state)).toBeNull()
    }
  })
})
