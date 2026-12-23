import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COUNT_UP_MS, useCountUp } from './useCountUp'

describe('useCountUp', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('rolls up from zero, then on from wherever it is', () => {
    const { result, rerender } = renderHook(({ target }) => useCountUp(target), {
      initialProps: { target: 1000 },
    })
    expect(result.current).toBe(0)
    act(() => vi.advanceTimersByTime(COUNT_UP_MS / 2))
    expect(result.current).toBeGreaterThan(0)
    expect(result.current).toBeLessThan(1000)
    act(() => vi.advanceTimersByTime(COUNT_UP_MS))
    expect(result.current).toBe(1000)

    rerender({ target: 2000 })
    act(() => vi.advanceTimersByTime(50))
    expect(result.current).toBeGreaterThanOrEqual(1000)
    act(() => vi.advanceTimersByTime(COUNT_UP_MS))
    expect(result.current).toBe(2000)
  })

  it('starts from the given number', () => {
    const { result } = renderHook(() => useCountUp(100, 35))
    expect(result.current).toBe(35)
    act(() => vi.advanceTimersByTime(COUNT_UP_MS + 50))
    expect(result.current).toBe(100)
  })

  it('jumps straight to the target under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    const { result } = renderHook(() => useCountUp(1000))
    expect(result.current).toBe(1000)
  })
})
