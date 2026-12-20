import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StageActions } from './StageActions'
import { stageCopy } from './stage-copy'

afterEach(cleanup)

const SUMMARY = '2 players, 8×8'

function local(overrides = {}) {
  return {
    canUndo: true,
    canRedo: false,
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    undoTitle: 'Take back the last move',
    redoTitle: 'Replay the last move',
    onNewGame: vi.fn(),
    finished: false,
    ...overrides,
  }
}

describe('StageActions', () => {
  it('offers undo, redo and a new game in a local game', () => {
    const controls = local()
    render(<StageActions local={controls} summary={SUMMARY} onSettings={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: stageCopy.undo }))
    expect(controls.onUndo).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: stageCopy.redo })).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByRole('button', { name: stageCopy.newGame }))
    expect(controls.onNewGame).toHaveBeenCalledTimes(1)
  })

  it('turns New game into a highlighted Play again once the game is over', () => {
    const controls = local({ finished: true })
    render(<StageActions local={controls} summary={SUMMARY} onSettings={vi.fn()} />)
    expect(screen.queryByRole('button', { name: stageCopy.newGame })).toBeNull()
    const again = screen.getByRole('button', { name: stageCopy.playAgain })
    expect(again.getAttribute('data-primary')).toBe('true')
    fireEvent.click(again)
    expect(controls.onNewGame).toHaveBeenCalledTimes(1)
  })

  it('names the settings button by what it opens and what is set', () => {
    const onSettings = vi.fn()
    render(<StageActions local={local()} summary={SUMMARY} onSettings={onSettings} />)
    fireEvent.click(screen.getByRole('button', { name: stageCopy.settingsName(SUMMARY) }))
    expect(onSettings).toHaveBeenCalledTimes(1)
  })

  it('online, swaps the history controls for the room, which opens the settings', () => {
    const onSettings = vi.fn()
    render(<StageActions room={{ code: 'K7QX' }} summary={SUMMARY} onSettings={onSettings} />)
    expect(screen.queryByRole('button', { name: stageCopy.undo })).toBeNull()
    expect(screen.queryByRole('button', { name: stageCopy.newGame })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: stageCopy.roomLabel('K7QX') }))
    expect(onSettings).toHaveBeenCalledTimes(1)
  })

  it('gives the host a start button when the room can start', () => {
    const onStart = vi.fn()
    render(
      <StageActions
        room={{ code: 'K7QX', start: { label: 'Start game', onStart } }}
        summary={SUMMARY}
        onSettings={vi.fn()}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }))
    expect(onStart).toHaveBeenCalledTimes(1)
  })
})
