import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FunModeProvider } from '../../../../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../../../../modes/fun-mode'
import { GulagSortVisualizer } from './GulagSortVisualizer'

const COUNTER = /sent to the gulag/

function renderVisualizer() {
  render(
    <FunModeProvider>
      <GulagSortVisualizer />
    </FunModeProvider>
  )
  fireEvent.click(screen.getByRole('button', { name: 'Start sorting the entered numbers' }))
}

describe('GulagSortVisualizer — sent-to-the-gulag counter', () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it('shows the counter once a run starts in Fun mode', () => {
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    renderVisualizer()
    expect(screen.getByText(COUNTER).textContent).toBe('0 sent to the gulag')
  })

  it('leaves the counter out in Professional mode', () => {
    renderVisualizer()
    expect(screen.queryByText(COUNTER)).toBeNull()
  })
})
