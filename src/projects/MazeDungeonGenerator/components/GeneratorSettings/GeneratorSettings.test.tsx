import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { GridSize, MazeView, Mode } from '../../maze-dungeon.types'
import { DEFAULTS, DUNGEON_ALGORITHMS, MAZE_ALGORITHMS, SIZE_LABELS, copy } from '../../data'
import { GeneratorParams } from '../../engine/share'
import { GeneratorSettings } from './GeneratorSettings'

function renderSettings(change: Partial<GeneratorParams> = {}) {
  const onChange = vi.fn()
  render(<GeneratorSettings params={{ ...DEFAULTS, seed: 1, ...change }} onChange={onChange} />)
  return onChange
}

const algorithmPicker = () => screen.queryByRole('combobox', { name: copy.algorithmLabel })

afterEach(cleanup)

describe('GeneratorSettings', () => {
  it('offers a maze algorithm only for a single maze', () => {
    renderSettings({ mode: Mode.maze, view: MazeView.single })
    expect(algorithmPicker()?.textContent).toContain(MAZE_ALGORITHMS[DEFAULTS.algorithm].name)

    cleanup()
    renderSettings({ mode: Mode.maze, view: MazeView.race })
    expect(algorithmPicker()).toBeNull()
  })

  it('swaps to the dungeon algorithms, with no race, in dungeon mode', () => {
    renderSettings({ mode: Mode.dungeon, view: MazeView.race })

    expect(algorithmPicker()?.textContent).toContain(
      DUNGEON_ALGORITHMS[DEFAULTS.dungeonAlgorithm].name
    )
    expect(screen.queryByRole('button', { name: copy.views[MazeView.race] })).toBeNull()
  })

  it('reports a change of mode, view and size', () => {
    const onChange = renderSettings()

    screen.getByRole('button', { name: copy.modes[Mode.dungeon] }).click()
    screen.getByRole('button', { name: copy.views[MazeView.race] }).click()
    screen.getByRole('button', { name: SIZE_LABELS[GridSize.large] }).click()

    expect(onChange).toHaveBeenCalledWith({ mode: Mode.dungeon })
    expect(onChange).toHaveBeenCalledWith({ view: MazeView.race })
    expect(onChange).toHaveBeenCalledWith({ size: GridSize.large })
  })
})
