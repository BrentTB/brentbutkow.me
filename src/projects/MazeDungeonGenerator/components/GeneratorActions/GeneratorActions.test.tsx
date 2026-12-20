import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { ShareOutcome } from '../../../../components/utils/useShareNote'
import { Mode } from '../../maze-dungeon.types'
import { DEFAULT_SPEED, copy } from '../../data'
import { GeneratorRun } from '../../hooks/useGeneratorRun'
import { GeneratorActions } from './GeneratorActions'

function fakeRun(overrides: Partial<GeneratorRun> = {}): GeneratorRun {
  return {
    isPaused: false,
    isFinished: false,
    speed: DEFAULT_SPEED,
    togglePause: vi.fn(),
    setSpeed: vi.fn(),
    stepOnce: vi.fn(),
    finish: vi.fn(),
    redraw: vi.fn(),
    version: 0,
    ...overrides,
  }
}

function renderActions(overrides: Partial<Parameters<typeof GeneratorActions>[0]> = {}) {
  const props = {
    run: fakeRun(),
    regenerateLabel: copy.regenerate[Mode.maze],
    onRegenerate: vi.fn(),
    shareOutcome: ShareOutcome.idle,
    onShare: vi.fn(),
    onExport: vi.fn(),
    isFullscreen: false,
    onToggleFullscreen: vi.fn(),
    ...overrides,
  }
  render(<GeneratorActions {...props} />)
  return props
}

afterEach(cleanup)

describe('GeneratorActions', () => {
  it('skips to the end, and stops offering to once finished', () => {
    const props = renderActions()
    screen.getByRole('button', { name: copy.finish }).click()
    expect(props.run.finish).toHaveBeenCalledOnce()

    cleanup()
    renderActions({ run: fakeRun({ isFinished: true }) })
    expect(screen.getByRole('button', { name: copy.finish }).hasAttribute('disabled')).toBe(true)
  })

  it('rolls a new maze and shares the current one', () => {
    const props = renderActions()
    screen.getByRole('button', { name: copy.regenerate[Mode.maze] }).click()
    screen.getByRole('button', { name: copy.share.button }).click()

    expect(props.onRegenerate).toHaveBeenCalledOnce()
    expect(props.onShare).toHaveBeenCalledOnce()
  })

  it('offers a PNG only when there is a single maze to save', () => {
    const props = renderActions()
    screen.getByRole('button', { name: copy.export }).click()
    expect(props.onExport).toHaveBeenCalledOnce()

    cleanup()
    renderActions({ onExport: undefined })
    expect(screen.queryByRole('button', { name: copy.export })).toBeNull()
  })

  it('names the full-screen control by what it will do', () => {
    renderActions({ isFullscreen: true })
    const control = screen.getByRole('button', { name: copy.fullscreen.exit })
    expect(control.getAttribute('aria-pressed')).toBe('true')
  })
})
