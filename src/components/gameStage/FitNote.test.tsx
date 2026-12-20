import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FitNote } from './FitNote'

const FULL = 'wins, straight up one rod'
const SHORT = 'wins'

/** Lays out the probe (the full text) and the box it has to fit in at the given widths. */
function layout(probeWidth: number, boxWidth: number) {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(probeWidth)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(boxWidth)
}

/** The visible note: the box's text minus the hidden probe's copy of the full note. */
const visibleNote = (container: HTMLElement) =>
  container.firstElementChild?.lastChild?.textContent ?? ''

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('FitNote', () => {
  it('shows the full note when it fits', () => {
    layout(120, 200)
    const { container } = render(<FitNote full={FULL} short={SHORT} />)
    expect(visibleNote(container)).toBe(FULL)
  })

  it('falls back to the short note rather than cutting the full one off', () => {
    layout(240, 200)
    const { container } = render(<FitNote full={FULL} short={SHORT} />)
    expect(visibleNote(container)).toBe(SHORT)
  })

  it('keeps the measuring copy away from screen readers', () => {
    layout(240, 200)
    render(<FitNote full={FULL} short={SHORT} />)
    expect(screen.getByText(FULL).getAttribute('aria-hidden')).toBe('true')
  })
})
