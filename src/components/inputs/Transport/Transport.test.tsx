import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { Transport, TransportSpeed } from './Transport'

const SPEEDS: readonly TransportSpeed[] = [
  { label: 'slow', rate: 0.5 },
  { label: 'normal', rate: 1 },
]
const STEP = 'Step once'

function renderTransport(overrides: Partial<Parameters<typeof Transport>[0]> = {}) {
  const props = {
    isPaused: false,
    speed: SPEEDS[1].rate,
    speeds: SPEEDS,
    onTogglePause: vi.fn(),
    onSpeed: vi.fn(),
    onStep: vi.fn(),
    stepLabel: STEP,
    ...overrides,
  }
  render(<Transport {...props} />)
  return props
}

afterEach(cleanup)

describe('Transport', () => {
  it('names the play control by what it will do', () => {
    renderTransport()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()

    cleanup()
    renderTransport({ isPaused: true })
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy()
  })

  it('only allows a step while paused', () => {
    renderTransport()
    expect(screen.getByRole('button', { name: STEP }).hasAttribute('disabled')).toBe(true)

    cleanup()
    const props = renderTransport({ isPaused: true })
    screen.getByRole('button', { name: STEP }).click()
    expect(props.onStep).toHaveBeenCalledOnce()
  })

  it('marks the current speed and reports a change', () => {
    const props = renderTransport({ speed: SPEEDS[0].rate })

    expect(screen.getByRole('button', { name: SPEEDS[0].label }).getAttribute('aria-pressed')).toBe(
      'true'
    )
    expect(screen.getByRole('button', { name: SPEEDS[1].label }).getAttribute('aria-pressed')).toBe(
      'false'
    )

    screen.getByRole('button', { name: SPEEDS[1].label }).click()
    expect(props.onSpeed).toHaveBeenCalledWith(SPEEDS[1].rate)
  })

  it('turns off play and step once there is nothing left to run', () => {
    renderTransport({ isPaused: true, isFinished: true })

    expect(screen.getByRole('button', { name: 'Play' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: STEP }).hasAttribute('disabled')).toBe(true)
  })
})
