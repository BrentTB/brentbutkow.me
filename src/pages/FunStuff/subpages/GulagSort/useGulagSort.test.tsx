import { describe, it, expect } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useGulagSort } from './useGulagSort'
import { performGulagSort } from './gulag-sort'

describe('useGulagSort', () => {
  it('starts empty and idle', () => {
    const { result } = renderHook(() => useGulagSort())
    expect(result.current.gulags).toEqual([])
    expect(result.current.isAnimating).toBe(false)
  })

  it('reset clears the gulags and stops animating', () => {
    const { result } = renderHook(() => useGulagSort())
    act(() => result.current.reset())
    expect(result.current.gulags).toEqual([])
    expect(result.current.isAnimating).toBe(false)
  })

  it('animates to a single ascending gulag', async () => {
    const { result } = renderHook(() => useGulagSort())
    // speed 0 → each frame delay is 0ms, so the animation resolves promptly.
    await act(async () => {
      await result.current.start([5, 2, 4, 1, 3], 0)
    })
    await waitFor(() => expect(result.current.isAnimating).toBe(false))

    expect(result.current.gulags).toHaveLength(1)
    const values = result.current.gulags[0].filter((b) => !b.removed).map((b) => b.value)
    expect(values).toEqual([1, 2, 3, 4, 5])
  })

  it('reset mid-animation cancels cleanly without throwing', async () => {
    const { result } = renderHook(() => useGulagSort())
    let startPromise!: Promise<void>
    act(() => {
      startPromise = result.current.start([5, 2, 4, 1, 3], 0)
    })
    act(() => result.current.reset())
    await expect(startPromise).resolves.toBeUndefined()
    expect(result.current.gulags).toEqual([])
    expect(result.current.isAnimating).toBe(false)
  })

  it('unmounting mid-animation cancels without throwing', async () => {
    const { result, unmount } = renderHook(() => useGulagSort())
    let startPromise!: Promise<void>
    act(() => {
      startPromise = result.current.start([5, 2, 4, 1, 3], 0)
    })
    unmount()
    await expect(startPromise).resolves.toBeUndefined()
  })

  it('counts every block sent down a gulag, not the merges back up', async () => {
    const numbers = [5, 2, 4, 1, 3]
    const frames = performGulagSort([numbers.map((value, i) => ({ value, id: `${i}` }))])
    const sentDown = frames.filter((frame) => !frame.isMerging).length
    expect(sentDown).toBeGreaterThan(0)
    expect(sentDown).toBeLessThan(frames.length)

    const { result } = renderHook(() => useGulagSort())
    await act(async () => {
      await result.current.start(numbers, 0)
    })
    await waitFor(() => expect(result.current.isAnimating).toBe(false))
    expect(result.current.sentToGulag).toBe(sentDown)

    act(() => result.current.reset())
    expect(result.current.sentToGulag).toBe(0)
  })
})
