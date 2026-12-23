import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePageVisible } from './usePageVisible'

const setHidden = (hidden: boolean) =>
  act(() => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden)
    document.dispatchEvent(new Event('visibilitychange'))
  })

describe('usePageVisible', () => {
  afterEach(() => vi.restoreAllMocks())

  it('follows the tab being hidden and shown', () => {
    const { result } = renderHook(() => usePageVisible())
    expect(result.current).toBe(true)
    setHidden(true)
    expect(result.current).toBe(false)
    setHidden(false)
    expect(result.current).toBe(true)
  })

  it('stops listening on unmount', () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    renderHook(() => usePageVisible()).unmount()
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
  })
})
