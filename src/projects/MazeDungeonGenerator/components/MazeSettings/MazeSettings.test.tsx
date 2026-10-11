import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MazeAlgorithm, MazeSize, MazeView } from '../../maze-dungeon.types'
import { MAZE_SIZES, copy } from '../../data'
import { MazeSettings } from './MazeSettings'

function renderSettings(view: MazeView) {
  const props = {
    view,
    algorithm: MazeAlgorithm.prim,
    size: MazeSize.medium,
    onView: vi.fn(),
    onAlgorithm: vi.fn(),
    onSize: vi.fn(),
  }
  render(<MazeSettings {...props} />)
  return props
}

afterEach(cleanup)

describe('MazeSettings', () => {
  it('offers an algorithm only for a single maze', () => {
    renderSettings(MazeView.single)
    expect(screen.getByRole('combobox', { name: copy.algorithmLabel })).toBeTruthy()

    cleanup()
    renderSettings(MazeView.race)
    expect(screen.queryByRole('combobox', { name: copy.algorithmLabel })).toBeNull()
  })

  it('reports a change of view and size', () => {
    const props = renderSettings(MazeView.single)

    screen.getByRole('button', { name: copy.views[MazeView.race] }).click()
    screen.getByRole('button', { name: MAZE_SIZES[MazeSize.large].label }).click()

    expect(props.onView).toHaveBeenCalledWith(MazeView.race)
    expect(props.onSize).toHaveBeenCalledWith(MazeSize.large)
  })
})
