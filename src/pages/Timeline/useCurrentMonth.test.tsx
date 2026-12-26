import { renderHook } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { monthIndex } from './engine/period'
import { BUILD_MONTH, useCurrentMonth } from './useCurrentMonth'

afterEach(() => {
  vi.useRealTimers()
})

describe('useCurrentMonth', () => {
  it('is baked in as a real month', () => {
    expect(Number.isInteger(BUILD_MONTH)).toBe(true)
  })

  it('renders the build month into prerendered HTML', () => {
    vi.useFakeTimers({ now: new Date(2040, 5, 15) })
    const Probe = () => useCurrentMonth()
    expect(renderToString(<Probe />)).toBe(String(BUILD_MONTH))
  })

  it('reports the end of the visitor’s current month in the browser', () => {
    vi.useFakeTimers({ now: new Date(2040, 11, 15) })
    const { result } = renderHook(() => useCurrentMonth())
    expect(result.current).toBe(monthIndex(2041, 0))
  })
})
