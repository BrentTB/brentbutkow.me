import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { IDLE_MS, useIdleStart } from './useIdleStart'

const onIdle = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  onIdle.mockClear()
})
afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
  vi.useRealTimers()
})

it('fires once after the page is left alone', () => {
  renderHook(() => useIdleStart(true, onIdle))
  vi.advanceTimersByTime(IDLE_MS - 1)
  expect(onIdle).not.toHaveBeenCalled()
  vi.advanceTimersByTime(IDLE_MS * 3)
  expect(onIdle).toHaveBeenCalledTimes(1)
})

it.each(['pointermove', 'keydown', 'scroll'])('starts the wait again on %s', (type) => {
  renderHook(() => useIdleStart(true, onIdle))
  vi.advanceTimersByTime(IDLE_MS - 1)
  window.dispatchEvent(new Event(type))
  vi.advanceTimersByTime(IDLE_MS - 1)
  expect(onIdle).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(onIdle).toHaveBeenCalledTimes(1)
})

it.each([
  ['a field has focus', '<textarea></textarea>'],
  ['a dialog is open', '<div aria-modal="true"></div>'],
])('holds off while %s', (_, html) => {
  document.body.innerHTML = html
  document.querySelector('textarea')?.focus()
  renderHook(() => useIdleStart(true, onIdle))
  vi.advanceTimersByTime(IDLE_MS * 3)
  expect(onIdle).not.toHaveBeenCalled()
})

it('does nothing when switched off', () => {
  renderHook(() => useIdleStart(false, onIdle))
  vi.advanceTimersByTime(IDLE_MS * 3)
  expect(onIdle).not.toHaveBeenCalled()
})
