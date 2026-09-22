import { describe, it, expect, beforeEach } from 'vitest'
import {
  loadHighScore,
  saveHighScore,
  loadChangelogFilters,
  saveChangelogFilters,
  DEFAULT_CHANGELOG_FILTERS,
  getVisibleChangelogEntries,
  saveGame,
  loadGame,
  clearSave,
  loadTutorialSeen,
  saveTutorialSeen,
} from './persistence'
import { createInitialState } from '../game-loop'
import { GamePhase } from '../types'
import { CALAMITY, PATH } from '../../data'

beforeEach(() => {
  localStorage.clear()
})

describe('loadHighScore', () => {
  it('returns 0 when no score saved', () => {
    expect(loadHighScore()).toBe(0)
  })

  it('returns the saved score', () => {
    localStorage.setItem('null-space-high-score', '42')
    expect(loadHighScore()).toBe(42)
  })

  it('returns 0 for invalid data', () => {
    localStorage.setItem('null-space-high-score', 'not-a-number')
    expect(loadHighScore()).toBe(0)
  })

  it('returns 0 for negative scores', () => {
    localStorage.setItem('null-space-high-score', '-10')
    expect(loadHighScore()).toBe(0)
  })
})

describe('saveHighScore', () => {
  it('saves when score is higher than current', () => {
    saveHighScore(100)
    expect(loadHighScore()).toBe(100)
  })

  it('does not overwrite higher existing score', () => {
    saveHighScore(200)
    saveHighScore(50)
    expect(loadHighScore()).toBe(200)
  })

  it('floors the score', () => {
    saveHighScore(99.7)
    expect(loadHighScore()).toBe(99)
  })
})

describe('loadTutorialSeen / saveTutorialSeen', () => {
  it('returns false when never seen', () => {
    expect(loadTutorialSeen()).toBe(false)
  })

  it('returns true after marking seen', () => {
    saveTutorialSeen()
    expect(loadTutorialSeen()).toBe(true)
  })

  it('returns false for any other stored value', () => {
    localStorage.setItem('null-space-tutorial-seen', 'yes')
    expect(loadTutorialSeen()).toBe(false)
  })
})

describe('loadChangelogFilters', () => {
  it('returns defaults when nothing stored', () => {
    expect(loadChangelogFilters()).toEqual(DEFAULT_CHANGELOG_FILTERS)
  })

  it('defaults architecture to false (hidden by default)', () => {
    expect(DEFAULT_CHANGELOG_FILTERS.architecture).toBe(false)
  })

  it('defaults all other categories to true', () => {
    expect(DEFAULT_CHANGELOG_FILTERS.breaking).toBe(true)
    expect(DEFAULT_CHANGELOG_FILTERS.features).toBe(true)
    expect(DEFAULT_CHANGELOG_FILTERS.balance).toBe(true)
    expect(DEFAULT_CHANGELOG_FILTERS.fixes).toBe(true)
    expect(DEFAULT_CHANGELOG_FILTERS.ui).toBe(true)
  })

  it('falls back to defaults on malformed JSON', () => {
    localStorage.setItem('null-space-changelog-filters', '{not valid json')
    expect(loadChangelogFilters()).toEqual(DEFAULT_CHANGELOG_FILTERS)
  })

  it('falls back to defaults when stored shape is wrong', () => {
    localStorage.setItem('null-space-changelog-filters', JSON.stringify({ foo: 1 }))
    expect(loadChangelogFilters()).toEqual(DEFAULT_CHANGELOG_FILTERS)
  })
})

describe('saveChangelogFilters', () => {
  it('round-trips a custom filter set', () => {
    const filters = {
      breaking: false,
      features: true,
      balance: false,
      fixes: true,
      ui: false,
      architecture: true,
    }
    saveChangelogFilters(filters)
    expect(loadChangelogFilters()).toEqual(filters)
  })
})

describe('getVisibleChangelogEntries', () => {
  const sample = [
    { version: '1.0.0', date: '2026-01-01', changes: { features: ['f1'], fixes: ['x1'] } },
    { version: '0.9.0', date: '2025-12-01', changes: { balance: ['b1'] } },
  ]
  const allOff = {
    breaking: false,
    features: false,
    balance: false,
    fixes: false,
    ui: false,
    architecture: false,
  }

  // Regression: with every filter off the old inline logic returned null per
  // entry, collapsing the changelog panel and trapping the filter menu. The
  // empty list is what now drives the UI's empty state instead.
  it('returns an empty list when all filters are off', () => {
    expect(getVisibleChangelogEntries(sample, allOff)).toEqual([])
  })

  it('keeps only the enabled categories that have items', () => {
    const result = getVisibleChangelogEntries(sample, { ...allOff, features: true })
    expect(result).toHaveLength(1)
    expect(result[0].version).toBe('1.0.0')
    expect(result[0].groups.map((g) => g.key)).toEqual(['features'])
    expect(result[0].groups[0].items).toEqual(['f1'])
  })

  it('drops entries left with no visible groups', () => {
    const result = getVisibleChangelogEntries(sample, { ...allOff, balance: true })
    expect(result.map((e) => e.version)).toEqual(['0.9.0'])
  })
})

describe('saveGame / loadGame / clearSave', () => {
  it('round-trips the game state and rng state', () => {
    const state = createInitialState()
    saveGame(state, 123456)
    const loaded = loadGame()
    expect(loaded).not.toBeNull()
    expect(loaded?.rngState).toBe(123456)
    expect(loaded?.state.phase).toBe(state.phase)
    expect(loaded?.state.ship.maxHp).toBe(state.ship.maxHp)
  })

  it('returns null when nothing is saved', () => {
    expect(loadGame()).toBeNull()
  })

  it('clearSave removes the save', () => {
    saveGame(createInitialState(), 1)
    clearSave()
    expect(loadGame()).toBeNull()
  })

  it('discards a corrupt or wrong-shape blob', () => {
    localStorage.setItem('null-space-save', '{not json')
    expect(loadGame()).toBeNull()
    localStorage.setItem(
      'null-space-save',
      JSON.stringify({ version: 1, rngState: 1, state: { foo: 1 } })
    )
    expect(loadGame()).toBeNull()
  })

  it('discards a save from an incompatible version', () => {
    const state = createInitialState()
    localStorage.setItem('null-space-save', JSON.stringify({ version: 999, rngState: 1, state }))
    expect(loadGame()).toBeNull()
  })

  // The move-order rework renamed the ship's drive fields and three upgrade IDs.
  // A v3 save is run-shaped enough to pass the structural check, so the version
  // gate is the only thing stopping it loading into a half-broken state.
  it('rejects a v3 save outright rather than half-loading it', () => {
    const state = createInitialState()
    localStorage.setItem('null-space-save', JSON.stringify({ version: 3, rngState: 1, state }))
    expect(loadGame()).toBeNull()
  })

  // Guards the `...state` spread class of bug: a new nested field on Ship that
  // nobody adds to the save path silently vanishes on reload.
  it('round-trips a live move order, waypoints and all', () => {
    const base = createInitialState()
    const points = [
      { x: 100, y: 100 },
      { x: 240, y: 100 },
      { x: 240, y: 380 },
    ]
    saveGame({ ...base, ship: { ...base.ship, moveOrder: { points, index: 1 } } }, 1)
    expect(loadGame()?.state.ship.moveOrder).toEqual({ points, index: 1 })
  })

  describe('move order sanitising', () => {
    // followPath reads these points every frame, so a hand-edited save must not
    // be able to hand it a NaN waypoint to chase forever or an unbounded list.
    const loadWithOrder = (moveOrder: unknown) => {
      const base = createInitialState()
      saveGame(base, 1)
      const raw = JSON.parse(localStorage.getItem('null-space-save')!)
      raw.state.ship.moveOrder = moveOrder
      localStorage.setItem('null-space-save', JSON.stringify(raw))
      return loadGame()?.state.ship.moveOrder
    }

    it.each([
      ['a non-finite coordinate', { points: [{ x: 0, y: null }], index: 0 }],
      ['a non-object waypoint', { points: ['nope'], index: 0 }],
      ['points that are not an array', { points: 'nope', index: 0 }],
      ['an empty point list', { points: [], index: 0 }],
      ['a fractional index', { points: [{ x: 0, y: 0 }], index: 0.5 }],
      ['a negative index', { points: [{ x: 0, y: 0 }], index: -1 }],
      ['an index past the end', { points: [{ x: 0, y: 0 }], index: 5 }],
      ['a non-object order', 'nope'],
    ])('parks the ship when the save has %s', (_label, moveOrder) => {
      expect(loadWithOrder(moveOrder)).toBeNull()
    })

    it('rejects a point list longer than the input layer can produce', () => {
      const points = Array.from({ length: PATH.maxPoints + 1 }, (_, i) => ({ x: i, y: 0 }))
      expect(loadWithOrder({ points, index: 0 })).toBeNull()
    })
  })

  it('migrates a pre-grouping save (flat spawn fields) into state.spawn', () => {
    // Write a current-version save, then rewrite its state in the old flat shape
    // (no `spawn`) to simulate a run saved before the spawn fields were grouped.
    saveGame(createInitialState(), 1)
    const raw = JSON.parse(localStorage.getItem('null-space-save')!) as {
      version: number
      rngState: number
      state: Record<string, unknown>
    }
    const legacy: Record<string, unknown> = {
      ...raw.state,
      waveTimer: 5,
      spawnQueue: ['drone'],
      spawnTimer: 1,
      totalWaveEnemies: 7,
      spawnedInWave: 3,
      waveElapsed: 2,
    }
    delete legacy.spawn
    localStorage.setItem('null-space-save', JSON.stringify({ ...raw, state: legacy }))

    expect(loadGame()?.state.spawn).toEqual({
      waveTimer: 5,
      queue: ['drone'],
      timer: 1,
      total: 7,
      spawned: 3,
      elapsed: 2,
    })
  })

  // Guards the loadGame backfill: a save written before kills/salvageOfferUsed
  // existed must load with those defaulted, not undefined — `kills` feeds the
  // leaderboard submission and would otherwise become NaN once summed.
  it('backfills kills and salvageOfferUsed on a save written before they existed', () => {
    saveGame(createInitialState(), 1)
    const raw = JSON.parse(localStorage.getItem('null-space-save')!) as {
      version: number
      rngState: number
      state: Record<string, unknown>
    }
    delete raw.state.kills
    delete raw.state.salvageOfferUsed
    localStorage.setItem('null-space-save', JSON.stringify(raw))

    const loaded = loadGame()
    expect(loaded?.state.kills).toBe(0)
    expect(loaded?.state.salvageOfferUsed).toBe(false)
  })

  // A save written before calamities existed must load with the timer defaulted,
  // not undefined — the loop counts down from it, so undefined would go NaN.
  it('backfills calamityTimer on a save written before it existed', () => {
    saveGame(createInitialState(), 1)
    const raw = JSON.parse(localStorage.getItem('null-space-save')!) as {
      version: number
      rngState: number
      state: Record<string, unknown>
    }
    delete raw.state.calamityTimer
    localStorage.setItem('null-space-save', JSON.stringify(raw))

    const loaded = loadGame()
    expect(loaded?.state.calamityTimer).toBe(CALAMITY.shockwaveIntervalMin)
  })

  // A save written before isTutorial existed is always a real run (auto-save
  // only fires at sector clears) — it must load as false, never undefined,
  // or the calamity scheduler's gate would misread it.
  it('backfills isTutorial=false on a save written before it existed', () => {
    saveGame(createInitialState(), 1)
    const raw = JSON.parse(localStorage.getItem('null-space-save')!) as {
      version: number
      rngState: number
      state: Record<string, unknown>
    }
    delete raw.state.isTutorial
    localStorage.setItem('null-space-save', JSON.stringify(raw))

    const loaded = loadGame()
    expect(loaded?.state.isTutorial).toBe(false)
  })

  it('round-trips kills, salvageOfferUsed, and calamityTimer', () => {
    const state = createInitialState()
    state.kills = 17
    state.salvageOfferUsed = true
    state.calamityTimer = 4.2
    saveGame(state, 1)

    const loaded = loadGame()
    expect(loaded?.state.kills).toBe(17)
    expect(loaded?.state.salvageOfferUsed).toBe(true)
    expect(loaded?.state.calamityTimer).toBe(4.2)
  })

  // Guards the loadGame ship backfill: a save written before wormContactCooldown
  // existed must load with it defaulted to 0, not undefined — the loop subtracts dt
  // from it each frame, so undefined would go NaN and permanently disable the Void
  // Worm contact i-frame (the gate `cooldown <= 0` is false for NaN forever).
  it('backfills ship.wormContactCooldown on a save written before it existed', () => {
    saveGame(createInitialState(), 1)
    const raw = JSON.parse(localStorage.getItem('null-space-save')!) as {
      version: number
      rngState: number
      state: { ship: Record<string, unknown> } & Record<string, unknown>
    }
    delete raw.state.ship.wormContactCooldown
    localStorage.setItem('null-space-save', JSON.stringify(raw))

    expect(loadGame()?.state.ship.wormContactCooldown).toBe(0)
  })

  // Same guard for the general post-hit i-frame: the loop subtracts dt each frame,
  // so a pre-damageIFrame save loading with undefined would go NaN and permanently
  // block all damage (the gate `damageIFrame > 0` is false for NaN, so it never
  // fires — but `Math.max(0, NaN - dt)` stays NaN and any later read breaks).
  it('backfills ship.damageIFrame on a save written before it existed', () => {
    saveGame(createInitialState(), 1)
    const raw = JSON.parse(localStorage.getItem('null-space-save')!) as {
      version: number
      rngState: number
      state: { ship: Record<string, unknown> } & Record<string, unknown>
    }
    delete raw.state.ship.damageIFrame
    localStorage.setItem('null-space-save', JSON.stringify(raw))

    expect(loadGame()?.state.ship.damageIFrame).toBe(0)
  })

  // Guards the post-clear warp coast surviving a save: warpDelay is a plain state
  // field, so a stale `...state` spread in save/load would silently drop it.
  it('round-trips warpDelay', () => {
    const state = createInitialState()
    state.warpDelay = 0.5
    saveGame(state, 1)

    expect(loadGame()?.state.warpDelay).toBe(0.5)
  })

  // A save written against an older phase set can carry a phase this build dropped
  // (e.g. the retired `waveComplete` pause). Loading it verbatim would strand the run
  // in a phase no overlay renders and no code advances, so it coerces to `playing`.
  it('coerces an unrecognised saved phase to playing', () => {
    saveGame(createInitialState(), 1)
    const raw = JSON.parse(localStorage.getItem('null-space-save')!) as {
      version: number
      rngState: number
      state: Record<string, unknown>
    }
    raw.state.phase = 'waveComplete'
    localStorage.setItem('null-space-save', JSON.stringify(raw))

    expect(loadGame()?.state.phase).toBe(GamePhase.playing)
  })

  // A live phase is left untouched — coercion only rescues unknown values.
  it('keeps a recognised saved phase', () => {
    const state = createInitialState()
    state.phase = GamePhase.paused
    saveGame(state, 1)

    expect(loadGame()?.state.phase).toBe(GamePhase.paused)
  })
})
