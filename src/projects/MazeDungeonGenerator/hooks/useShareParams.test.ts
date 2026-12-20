import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { StrictMode, createElement, ReactNode } from 'react'
import { renderHook, act, cleanup } from '@testing-library/react'
import { DungeonAlgorithm, GridSize, MazeAlgorithm, MazeView, Mode } from '../maze-dungeon.types'
import { ShareOutcome } from '../../../components/utils/useShareNote'
import { copy } from '../data'
import { GeneratorParams, decodeParams, encodeParams } from '../engine/share'
import { useShareParams } from './useShareParams'

const PARAMS: GeneratorParams = {
  mode: Mode.maze,
  dungeonAlgorithm: DungeonAlgorithm.drunkard,
  algorithm: MazeAlgorithm.kruskal,
  size: GridSize.small,
  view: MazeView.single,
  seed: 12345,
}

function setHash(hash: string) {
  window.history.replaceState(null, '', `${window.location.pathname}${hash}`)
}

beforeEach(() => setHash(''))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  setHash('')
})

describe('useShareParams', () => {
  it('hands over the maze in the hash once, even under StrictMode', () => {
    setHash(`#${encodeParams(PARAMS)}`)
    const onArrive = vi.fn()
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(StrictMode, null, children)

    const { result } = renderHook(() => useShareParams(onArrive), { wrapper })

    expect(onArrive).toHaveBeenCalledOnce()
    expect(onArrive).toHaveBeenCalledWith(PARAMS)
    expect(result.current.outcome).toBe(ShareOutcome.loaded)
    expect(result.current.note).toBe(copy.share.loaded)
  })

  it('hands over null and says nothing when there is no maze in the hash', () => {
    const onArrive = vi.fn()
    const { result } = renderHook(() => useShareParams(onArrive))

    expect(onArrive).toHaveBeenCalledWith(null)
    expect(result.current.note).toBeNull()
  })

  it('writes the maze into the hash and the clipboard', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { result } = renderHook(() => useShareParams(() => {}))

    await act(async () => result.current.share(PARAMS))

    expect(decodeParams(window.location.hash)).toEqual(PARAMS)
    expect(writeText).toHaveBeenCalledWith(window.location.href)
    expect(result.current.outcome).toBe(ShareOutcome.copied)
  })
})
