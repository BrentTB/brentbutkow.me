import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  currentOutage,
  endLoadShedding,
  formatCountdown,
  MS_PER_STAGE,
  startLoadShedding,
} from './load-shedding'
import { LoadShedding } from './LoadShedding'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  act(endLoadShedding)
  vi.useRealTimers()
})

it('never starts by itself', () => {
  const { container } = render(<LoadShedding />)
  act(() => vi.advanceTimersByTime(60 * 60 * 1000))
  expect(container.childElementCount).toBe(0)
})

it('gives the stage, and ends when it says it will', () => {
  render(<LoadShedding />)
  act(() => startLoadShedding(2))
  expect(screen.getByRole('status').textContent).toContain('Stage 2')
  act(() => vi.advanceTimersByTime(2 * MS_PER_STAGE - 1000))
  expect(currentOutage()).not.toBeNull()
  act(() => vi.advanceTimersByTime(1000))
  expect(currentOutage()).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
})

it('points the torch at the pointer', () => {
  const { container } = render(<LoadShedding />)
  act(() => startLoadShedding(1))
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: 12, clientY: 34 }))
  const dark = container.firstElementChild as HTMLElement
  expect(dark.style.getPropertyValue('--x')).toBe('12px')
  expect(dark.style.getPropertyValue('--y')).toBe('34px')
})

it('ends early with the generator', () => {
  render(<LoadShedding />)
  act(() => startLoadShedding(8))
  fireEvent.click(screen.getByRole('button'))
  expect(currentOutage()).toBeNull()
})

it('counts down in minutes and seconds', () => {
  expect(formatCountdown(65_000)).toBe('1:05')
  expect(formatCountdown(-5)).toBe('0:00')
})
