import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../../modes/fun-mode'
import { FunNote } from './FunNote'

const NOTE = 'Built a doorbell.'
const renderNote = (note?: string) =>
  render(
    <FunModeProvider>
      <FunNote note={note} />
    </FunModeProvider>
  )

describe('FunNote', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('shows the note in Fun mode', () => {
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    renderNote(NOTE)
    expect(screen.getByText(NOTE)).toBeTruthy()
  })

  it('renders nothing in Professional mode', () => {
    const { container } = renderNote(NOTE)
    expect(container.textContent).toBe('')
  })

  it('renders nothing in Fun mode when the row has no note', () => {
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    const { container } = renderNote()
    expect(container.textContent).toBe('')
  })
})
