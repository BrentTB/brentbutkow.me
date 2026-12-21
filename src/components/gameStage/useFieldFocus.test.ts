import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useFieldFocus } from './useFieldFocus'

describe('useFieldFocus', () => {
  it('targets nothing until a field is aimed at', () => {
    const { result } = renderHook(() => useFieldFocus<'a' | 'b'>())
    result.current.register('a')(document.createElement('input'))
    expect(result.current.target()).toBeNull()
  })

  it('targets the aimed field, and nothing once aimed at null', () => {
    const { result } = renderHook(() => useFieldFocus<'a' | 'b'>())
    const a = document.createElement('input')
    const b = document.createElement('input')
    result.current.register('a')(a)
    result.current.register('b')(b)
    result.current.aim('b')
    expect(result.current.target()).toBe(b)
    result.current.aim(null)
    expect(result.current.target()).toBeNull()
  })

  it('forgets a field once it unmounts', () => {
    const { result } = renderHook(() => useFieldFocus<'a'>())
    result.current.register('a')(document.createElement('input'))
    result.current.register('a')(null)
    result.current.aim('a')
    expect(result.current.target()).toBeNull()
  })
})
