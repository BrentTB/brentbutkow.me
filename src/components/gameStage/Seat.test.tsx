import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Seat, SeatSide } from './Seat'

afterEach(cleanup)

const base = {
  disc: <span />,
  name: 'Dark',
  active: false,
  won: false,
  rgb: '243, 239, 231',
  side: SeatSide.left,
}

describe('Seat', () => {
  it('lights up on its turn and carries its colour for the glow', () => {
    const { container } = render(<Seat {...base} active note="to play" />)
    const seat = container.firstElementChild as HTMLElement
    expect(seat.getAttribute('data-active')).toBe('true')
    expect(seat.style.getPropertyValue('--seat-rgb')).toBe(base.rgb)
    expect(screen.getByText('to play')).toBeTruthy()
  })

  it('marks the winner and shows a score only when given one', () => {
    const { container, rerender } = render(<Seat {...base} won />)
    expect((container.firstElementChild as HTMLElement).getAttribute('data-won')).toBe('true')
    expect(screen.queryByText('12')).toBeNull()
    rerender(<Seat {...base} won score={12} />)
    expect(screen.getByText('12')).toBeTruthy()
  })

  it('shows a tag beside the name', () => {
    render(<Seat {...base} tag="You" />)
    expect(screen.getByText('You')).toBeTruthy()
  })

  it('opens the name for editing on a double-click, and only when it can be edited', () => {
    const onEdit = vi.fn()
    const { container, rerender } = render(<Seat {...base} onEdit={onEdit} />)
    const seat = container.firstElementChild as HTMLElement
    fireEvent.click(seat)
    expect(onEdit).not.toHaveBeenCalled()
    fireEvent.doubleClick(seat)
    expect(onEdit).toHaveBeenCalledTimes(1)
    rerender(<Seat {...base} />)
    expect(seat.hasAttribute('data-editable')).toBe(false)
  })
})
