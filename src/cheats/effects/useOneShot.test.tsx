import { act, cleanup, renderHook } from '@testing-library/react'
import { ReactNode } from 'react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routePaths } from '../../routes/routes.paths'
import { showPage, stubReducedMotion } from './render-cheat-hook'
import { useOneShot } from './useOneShot'

const stop = vi.fn()
const play = vi.fn<(page: Element, still: boolean) => () => void>(() => stop)
const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>
const render = (count: number) =>
  renderHook(
    (props: { count: number }) => {
      useOneShot(props.count, play)
      return useNavigate()
    },
    { wrapper, initialProps: { count } }
  )

describe('useOneShot', () => {
  beforeEach(() => {
    stop.mockClear()
    play.mockClear()
  })
  afterEach(() => {
    cleanup()
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  it('plays once per count, and not for a count it mounts with', () => {
    const page = showPage('<p>hi</p>')
    const { rerender } = render(2)
    expect(play).not.toHaveBeenCalled()
    rerender({ count: 3 })
    rerender({ count: 3 })
    expect(play).toHaveBeenCalledTimes(1)
    expect(play).toHaveBeenCalledWith(page, false)
  })

  it('ends the last one before starting another', () => {
    showPage('<p>hi</p>')
    const { rerender } = render(0)
    rerender({ count: 1 })
    expect(stop).not.toHaveBeenCalled()
    rerender({ count: 2 })
    expect(stop).toHaveBeenCalledTimes(1)
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('only ends it when the count drops back', () => {
    showPage('<p>hi</p>')
    const { rerender } = render(0)
    rerender({ count: 1 })
    rerender({ count: 0 })
    expect(stop).toHaveBeenCalledTimes(1)
    expect(play).toHaveBeenCalledTimes(1)
    rerender({ count: 1 })
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('ends it on the way to another page', () => {
    showPage('<p>hi</p>')
    const { rerender, result } = render(0)
    rerender({ count: 1 })
    act(() => void result.current(routePaths.projects))
    expect(stop).toHaveBeenCalled()
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('passes reduced motion on', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    const page = showPage('<p>hi</p>')
    render(0).rerender({ count: 1 })
    expect(play).toHaveBeenCalledWith(page, true)
  })
})
