import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SeatClock } from './SeatClock'
import { formatClock } from './useTurnClock'

afterEach(cleanup)

const LIMIT = 60

describe('SeatClock', () => {
  it('shows the full allowance, muted, on the seat that is waiting', () => {
    const soon = new Date(Date.now() + 30_000).toISOString()
    render(<SeatClock turnEndsAt={soon} limitSeconds={LIMIT} active={false} />)
    expect(screen.getByText(formatClock(LIMIT)).getAttribute('data-idle')).toBe('true')
  })

  it('counts down on the seat to move', () => {
    const soon = new Date(Date.now() + 30_000).toISOString()
    render(<SeatClock turnEndsAt={soon} limitSeconds={LIMIT} active />)
    const clock = screen.getByText(/^0:\d\d$/)
    expect(clock.textContent).not.toBe(formatClock(LIMIT))
    expect(clock.hasAttribute('data-idle')).toBe(false)
    expect(clock.hasAttribute('data-low')).toBe(false)
  })

  it('flags the last few seconds as low', () => {
    const almost = new Date(Date.now() + 5_000).toISOString()
    render(<SeatClock turnEndsAt={almost} limitSeconds={LIMIT} active />)
    expect(screen.getByText(/^0:0\d$/).getAttribute('data-low')).toBe('true')
  })

  it('shows the allowance before the first deadline arrives', () => {
    render(<SeatClock turnEndsAt={null} limitSeconds={LIMIT} active />)
    expect(screen.getByText(formatClock(LIMIT))).toBeTruthy()
  })
})
