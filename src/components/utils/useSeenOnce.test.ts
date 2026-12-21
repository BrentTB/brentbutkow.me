import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useSeenOnce } from './useSeenOnce'

type Callback = (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void

// jsdom has no IntersectionObserver: install one that records its callback so a test can scroll.
function mockObserver() {
  const observers: { callback: Callback; disconnect: ReturnType<typeof vi.fn> }[] = []
  class FakeObserver {
    disconnect = vi.fn()
    constructor(callback: Callback) {
      observers.push({ callback, disconnect: this.disconnect })
    }
    observe() {}
  }
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  return observers
}

const ref = { current: document.createElement('ul') }

describe('useSeenOnce', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('turns true when the element scrolls in, and stays true after it leaves', () => {
    const observers = mockObserver()
    const { result } = renderHook(() => useSeenOnce(ref, true))
    expect(result.current).toBe(false)

    act(() => observers[0].callback([{ isIntersecting: false }]))
    expect(result.current).toBe(false)

    act(() => observers[0].callback([{ isIntersecting: true }]))
    expect(result.current).toBe(true)
    expect(observers[0].disconnect).toHaveBeenCalled()
  })

  it('observes nothing and reports false while disabled', () => {
    const observers = mockObserver()
    const { result } = renderHook(() => useSeenOnce(ref, false))
    expect(observers).toHaveLength(0)
    expect(result.current).toBe(false)
  })

  it('reports true straight away without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { result } = renderHook(() => useSeenOnce(ref, true))
    expect(result.current).toBe(true)
  })
})
