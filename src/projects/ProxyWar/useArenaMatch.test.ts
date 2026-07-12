import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { PLAYBACK_SPEEDS, useArenaMatch } from './useArenaMatch'
import { ARENA_RULES } from './data'
import { simulateMatch } from './engine/match'
import { makeReplayKey } from './engine/replay/replay-key'
import { brawler } from './bots/house/brawler'
import { sittingDuck } from './bots/house/sitting-duck'

// Manual RAF pump: callbacks queue up and fire only when the test advances the clock.
// cancelAnimationFrame must really cancel — the hook re-subscribes on pause/speed changes, and a
// leaky stub would leave ghost loops running.
let rafCallbacks = new Map<number, FrameRequestCallback>()
let nextRafId = 1
let now = 0

function pumpFrames(count: number, frameMs = 1000 / ARENA_RULES.tickRate) {
  for (let i = 0; i < count; i++) {
    now += frameMs
    const callbacks = [...rafCallbacks.values()]
    rafCallbacks.clear()
    act(() => callbacks.forEach((cb) => cb(now)))
  }
}

beforeEach(() => {
  rafCallbacks = new Map()
  nextRafId = 1
  now = 0
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    const id = nextRafId++
    rafCallbacks.set(id, cb)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    rafCallbacks.delete(id)
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// A short real match with a death (brawler destroys the duck) — playback fixtures.
const match = simulateMatch(makeReplayKey(4, brawler.id, sittingDuck.id), [brawler, sittingDuck])
const lastIndex = match.states.length - 1

describe('useArenaMatch', () => {
  it('starts playing from tick 0 when a match loads', () => {
    const { result } = renderHook(() => useArenaMatch(match))
    expect(result.current.index).toBe(0)
    expect(result.current.playing).toBe(true)
  })

  it('advances one tick per frame at 1× and scales with speed', () => {
    const { result } = renderHook(() => useArenaMatch(match))
    pumpFrames(1) // first frame establishes the clock baseline
    pumpFrames(10)
    const at1x = result.current.index
    expect(at1x).toBeGreaterThanOrEqual(9)
    expect(at1x).toBeLessThanOrEqual(11)

    act(() => result.current.setSpeed(4))
    pumpFrames(11) // speed change re-baselines the clock, costing one frame
    expect(result.current.index - at1x).toBeGreaterThanOrEqual(38)
    expect(result.current.index - at1x).toBeLessThanOrEqual(44)
  })

  it('pauses and resumes without losing position', () => {
    const { result } = renderHook(() => useArenaMatch(match))
    pumpFrames(6)
    act(() => result.current.togglePlay())
    const frozen = result.current.index
    pumpFrames(20)
    expect(result.current.index).toBe(frozen)
    act(() => result.current.togglePlay())
    pumpFrames(6)
    expect(result.current.index).toBeGreaterThan(frozen)
  })

  it('scrubs to any tick, clamped to the match bounds', () => {
    const { result } = renderHook(() => useArenaMatch(match))
    act(() => result.current.scrubTo(50))
    expect(result.current.index).toBe(50)
    act(() => result.current.scrubTo(-10))
    expect(result.current.index).toBe(0)
    act(() => result.current.scrubTo(lastIndex + 500))
    expect(result.current.index).toBe(lastIndex)
  })

  it('holds for the hitstop at the death tick, shows K.O., and stops at the end', () => {
    const { result } = renderHook(() => useArenaMatch(match))
    act(() => result.current.setSpeed(4))
    // Play well past the whole match duration.
    pumpFrames(Math.ceil(lastIndex / 4) + 60)
    expect(result.current.index).toBe(lastIndex)
    expect(result.current.playing).toBe(false)
    expect(result.current.atEnd).toBe(true)
    expect(result.current.koVisible).toBe(true)
  })

  it('replay and play-at-end restart from tick 0', () => {
    const { result } = renderHook(() => useArenaMatch(match))
    act(() => result.current.togglePlay()) // pause
    act(() => result.current.scrubTo(lastIndex))
    act(() => result.current.togglePlay()) // paused at end → restart
    expect(result.current.index).toBe(0)
    expect(result.current.playing).toBe(true)

    act(() => result.current.replay())
    expect(result.current.index).toBe(0)
    expect(result.current.playing).toBe(true)
  })

  it('exposes the supported speeds', () => {
    expect(PLAYBACK_SPEEDS).toContain(1)
    expect(PLAYBACK_SPEEDS[PLAYBACK_SPEEDS.length - 1]).toBe(4)
  })
})
