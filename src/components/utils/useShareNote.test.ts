import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { renderHook, act, cleanup } from '@testing-library/react'
import { ShareOutcome, useShareNote } from './useShareNote'

const LINGER = 1000
const LINK = 'https://example.test/page#a=1'
const MESSAGES = { copied: 'copied it', inBar: 'in the bar' }

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
}

beforeEach(() => {
  vi.spyOn(window.history, 'replaceState').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useShareNote', () => {
  it('shows a note and clears it after the linger', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useShareNote(LINGER))

    act(() => result.current.say('hello', ShareOutcome.loaded))
    expect(result.current.note).toBe('hello')
    expect(result.current.outcome).toBe(ShareOutcome.loaded)

    act(() => vi.advanceTimersByTime(LINGER))
    expect(result.current.note).toBeNull()
    expect(result.current.outcome).toBe(ShareOutcome.idle)
  })

  it('puts the link in the address bar and on the clipboard', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubClipboard(writeText)
    const { result } = renderHook(() => useShareNote(LINGER))

    await act(() => result.current.publish(LINK, MESSAGES))

    expect(window.history.replaceState).toHaveBeenCalledWith(null, '', LINK)
    expect(writeText).toHaveBeenCalledWith(LINK)
    expect(result.current.note).toBe(MESSAGES.copied)
    expect(result.current.outcome).toBe(ShareOutcome.copied)
  })

  it('falls back to the address bar when the clipboard refuses', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')))
    const { result } = renderHook(() => useShareNote(LINGER))

    await act(() => result.current.publish(LINK, MESSAGES))

    expect(window.history.replaceState).toHaveBeenCalledWith(null, '', LINK)
    expect(result.current.outcome).toBe(ShareOutcome.inBar)
    expect(result.current.note).toBe(MESSAGES.inBar)
  })

  it('reports unmounting so late async results can be dropped', () => {
    const { result, unmount } = renderHook(() => useShareNote(LINGER))
    const isMounted = result.current.isMounted
    expect(isMounted()).toBe(true)
    unmount()
    expect(isMounted()).toBe(false)
  })
})
