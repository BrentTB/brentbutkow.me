import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFlipSettling } from './useFlipSettling'

type Props = { positionKey: number; cascadeMs: number }

const CASCADE_MS = 900

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const mount = () =>
  renderHook(({ positionKey, cascadeMs }: Props) => useFlipSettling(positionKey, cascadeMs), {
    initialProps: { positionKey: 0, cascadeMs: 0 },
  })

describe('useFlipSettling', () => {
  it('is settled on the opening position', () => {
    expect(mount().result.current).toBe(false)
  })

  it('holds for as long as a new move’s cascade runs', () => {
    const { result, rerender } = mount()
    rerender({ positionKey: 1, cascadeMs: CASCADE_MS })
    expect(result.current).toBe(true)
    act(() => vi.advanceTimersByTime(CASCADE_MS - 1))
    expect(result.current).toBe(true)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe(false)
  })

  it('does not hold for a change that turns nothing (a pass, an undo)', () => {
    const { result, rerender } = mount()
    rerender({ positionKey: 1, cascadeMs: 0 })
    expect(result.current).toBe(false)
  })

  it('times a second move from when it lands', () => {
    const { result, rerender } = mount()
    rerender({ positionKey: 1, cascadeMs: CASCADE_MS })
    act(() => vi.advanceTimersByTime(CASCADE_MS / 2))
    rerender({ positionKey: 2, cascadeMs: CASCADE_MS })
    act(() => vi.advanceTimersByTime(CASCADE_MS / 2))
    expect(result.current).toBe(true)
    act(() => vi.advanceTimersByTime(CASCADE_MS / 2))
    expect(result.current).toBe(false)
  })

  it('clears at once under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }))
    const { result, rerender } = mount()
    rerender({ positionKey: 1, cascadeMs: CASCADE_MS })
    act(() => vi.advanceTimersByTime(0))
    expect(result.current).toBe(false)
  })
})
