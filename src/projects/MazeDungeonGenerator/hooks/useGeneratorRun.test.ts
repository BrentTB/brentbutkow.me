import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { renderHook, act, cleanup } from '@testing-library/react'
import { DEFAULT_SPEED, MAX_CATCH_UP_SECONDS } from '../data'
import { Runner, useGeneratorRun } from './useGeneratorRun'

let nextFrame: FrameRequestCallback | null = null
let clock = 0

function frame(deltaMs: number) {
  clock += deltaMs
  const callback = nextFrame
  nextFrame = null
  act(() => callback?.(clock))
}

beforeEach(() => {
  clock = 0
  nextFrame = null
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    nextFrame = callback
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    nextFrame = null
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** A runner with `total` steps that counts how many it has taken. */
function counter(total: number) {
  const runner = {
    taken: 0,
    advance() {
      if (runner.taken >= total) return false
      runner.taken++
      return true
    },
  }
  return runner
}

const RATE = 10

function setup(runners: readonly Runner[], startPaused = false) {
  const draw = vi.fn()
  const hook = renderHook(
    ({ list }) => useGeneratorRun({ runners: list, stepsPerSecond: RATE, draw, startPaused }),
    { initialProps: { list: runners } }
  )
  // The first frame only sets the clock.
  frame(0)
  return { ...hook, draw }
}

describe('useGeneratorRun', () => {
  it('takes steps at the rate times the speed, carrying fractions between frames', () => {
    const runner = counter(1000)
    setup([runner])

    // 10 steps a second at 1x: 50ms is half a step, so nothing yet; the second 50ms completes it.
    frame(50)
    expect(runner.taken).toBe(0)
    frame(50)
    expect(runner.taken).toBe(1)
    frame(100)
    expect(runner.taken).toBe(2 * DEFAULT_SPEED)
  })

  it('runs every runner at the same pace and finishes when the slowest is done', () => {
    const fast = counter(1)
    const slow = counter(3)
    const { result } = setup([fast, slow])

    for (let count = 0; count < 3; count++) frame(100)
    expect(fast.taken).toBe(1)
    expect(slow.taken).toBe(3)
    expect(result.current.isFinished).toBe(false)

    frame(100)
    expect(result.current.isFinished).toBe(true)
    expect(result.current.isPaused).toBe(true)
  })

  it('does nothing while paused, and steps once on request', () => {
    const runner = counter(10)
    const { result } = setup([runner], true)

    frame(1000)
    expect(runner.taken).toBe(0)

    act(() => result.current.stepOnce())
    expect(runner.taken).toBe(1)

    act(() => result.current.togglePause())
    frame(100)
    expect(runner.taken).toBe(2)
  })

  it('caps how far a late frame catches up', () => {
    const runner = counter(1000)
    setup([runner])

    // A background tab coming back after ten seconds.
    frame(10_000)
    expect(runner.taken).toBe(Math.max(1, Math.floor(RATE * MAX_CATCH_UP_SECONDS)))
  })

  it('finishes everything at once on request and draws the result', () => {
    const runner = counter(500)
    const { result, draw } = setup([runner])
    draw.mockClear()

    act(() => result.current.finish())
    frame(16)

    expect(runner.taken).toBe(500)
    expect(result.current.isFinished).toBe(true)
    expect(draw).toHaveBeenCalledOnce()
  })

  it('starts over when handed new runners', () => {
    const first = counter(1)
    const { result, rerender } = setup([first])
    act(() => result.current.finish())
    expect(result.current.isFinished).toBe(true)

    const second = counter(5)
    rerender({ list: [second] })
    expect(result.current.isFinished).toBe(false)
    expect(result.current.isPaused).toBe(false)

    frame(100)
    expect(second.taken).toBe(1)
  })

  it('only draws on frames where something changed', () => {
    const runner = counter(100)
    const { result, draw } = setup([runner], true)
    draw.mockClear()

    frame(16)
    expect(draw).not.toHaveBeenCalled()

    act(() => result.current.redraw())
    frame(16)
    expect(draw).toHaveBeenCalledOnce()
  })

  it('stops the loop on unmount', () => {
    const { unmount } = setup([counter(10)])
    unmount()
    expect(nextFrame).toBeNull()
  })
})
