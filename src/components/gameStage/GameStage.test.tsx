import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameStage } from './GameStage'
import { stageCopy } from './stage-copy'

afterEach(cleanup)

const base = { seats: [null, null] as const, actions: null, status: 'Dark to play', children: null }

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

  it('puts a swap button between the seats when the game offers one', () => {
    const onSwap = vi.fn()
    render(<GameStage {...base} seats={['Left', 'Right']} onSwap={onSwap} />)
    const swap = screen.getByRole('button', { name: stageCopy.swapSeats })
    const text = swap.parentElement?.textContent
    expect(text?.indexOf('Left')).toBeLessThan(text?.indexOf('Right') ?? -1)
    expect(swap.previousSibling?.textContent).toBe('Left')
    fireEvent.click(swap)
    expect(onSwap).toHaveBeenCalledOnce()
  })

  it('has no swap button without a handler', () => {
    render(<GameStage {...base} seats={['Left', 'Right']} />)
    expect(screen.queryByRole('button', { name: stageCopy.swapSeats })).toBeNull()
  })
})
