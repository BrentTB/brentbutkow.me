import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { FunModeProvider } from '../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../modes/fun-mode'
import { TillSlip } from './TillSlip'

const show = () =>
  render(
    <FunModeProvider>
      <TillSlip />
    </FunModeProvider>
  )
const slip = () => screen.queryByText(/TOTAL/)

afterEach(() => {
  cleanup()
  localStorage.clear()
})

it('is there while the browser prints in Fun mode, and at no other time', () => {
  localStorage.setItem(FUN_MODE_CLASS, 'true')
  show()
  expect(slip()).toBeNull()
  // Not wrapped in act: the browser takes its copy as soon as the event returns.
  window.dispatchEvent(new Event('beforeprint'))
  expect(slip()).not.toBeNull()
  act(() => void window.dispatchEvent(new Event('afterprint')))
  expect(slip()).toBeNull()
})

it('leaves Professional mode to print the page', () => {
  show()
  window.dispatchEvent(new Event('beforeprint'))
  expect(slip()).toBeNull()
})
