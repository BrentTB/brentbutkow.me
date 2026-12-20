import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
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
})
