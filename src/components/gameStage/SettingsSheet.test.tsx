import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Field, SettingsSheet, SheetSection } from './SettingsSheet'
import { stageCopy } from './stage-copy'

afterEach(cleanup)

const FOOTNOTE = 'Changing the board starts a new game.'

function Harness({
  footnote,
  marked = false,
  focusBoard = false,
}: {
  footnote?: string
  marked?: boolean
  focusBoard?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        open
      </button>
      <SettingsSheet
        open={open}
        onClose={() => setOpen(false)}
        footnote={footnote}
        initialFocus={
          focusBoard ? () => screen.getByLabelText<HTMLInputElement>('board') : undefined
        }
      >
        <SheetSection title="Match">
          <Field label="Board" marked={marked} hint="A hint">
            <input aria-label="board" defaultValue="Dark" />
          </Field>
        </SheetSection>
      </SettingsSheet>
    </>
  )
}

const dialog = () => screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement

describe('SettingsSheet', () => {
  it('opens as a modal and is named by its title', () => {
    render(<Harness />)
    expect(dialog().open).toBe(false)
    fireEvent.click(screen.getByText('open'))
    expect(dialog().open).toBe(true)
    expect(screen.getByRole('dialog', { name: stageCopy.sheetTitle })).toBeTruthy()
  })

  it('closes on Done', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('open'))
    fireEvent.click(screen.getByRole('button', { name: stageCopy.done }))
    expect(dialog().open).toBe(false)
  })

  it('closes on a click on the backdrop, but not on a click inside', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('open'))
    fireEvent.click(screen.getByLabelText('board'))
    expect(dialog().open).toBe(true)
    fireEvent.click(dialog())
    expect(dialog().open).toBe(false)
  })

  it('stays in step when the browser closes it (Esc)', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('open'))
    act(() => dialog().close())
    // Reopening proves the parent heard the close: an `open` stuck at true would not re-run the effect.
    fireEvent.click(screen.getByText('open'))
    expect(dialog().open).toBe(true)
  })

  it('shows the footnote and the marks that point at it only when asked', () => {
    const { rerender } = render(<Harness />)
    expect(screen.queryByText(FOOTNOTE)).toBeNull()
    expect(screen.queryByText('*', { exact: false })).toBeNull()
    rerender(<Harness footnote={FOOTNOTE} marked />)
    expect(screen.getByText(FOOTNOTE, { exact: false })).toBeTruthy()
    expect(screen.getAllByText('*', { exact: false })).toHaveLength(2)
  })

  it('opens on the field it is pointed at, with its text selected to type over', () => {
    render(<Harness focusBoard />)
    fireEvent.click(screen.getByText('open'))
    const field = screen.getByLabelText<HTMLInputElement>('board')
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, field.value.length])
  })
})
