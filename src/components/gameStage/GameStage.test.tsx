import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { GameStage } from './GameStage'

afterEach(cleanup)

const base = { seats: null, actions: null, status: 'Dark to play', children: null }

describe('GameStage', () => {
  it('hangs a notice in the bar, outside the live status line', () => {
    render(<GameStage {...base} notice="Light had no move and passed" />)
    const notice = screen.getByText('Light had no move and passed')
    expect(notice.closest('[aria-live]')).toBeNull()
    expect(screen.getByText(base.status).getAttribute('aria-live')).toBe('polite')
  })

  it('renders no notice box when there is nothing to say', () => {
    const { container } = render(<GameStage {...base} notice={false} />)
    expect(container.textContent).toBe(base.status)
  })
})
