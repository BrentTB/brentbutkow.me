import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOCKED_ATTRIBUTE, useSearchlights } from './useSearchlights'

const SIZE = 400
const CENTRE = SIZE / 2

let container: HTMLElement
const lights = () => [...container.querySelectorAll<HTMLElement>('i')]
const locked = () => lights().map((light) => light.hasAttribute(LOCKED_ATTRIBUTE))
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

function move(x: number, y: number, pointerType = 'mouse') {
  const event = new MouseEvent('pointermove', { clientX: x, clientY: y })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  window.dispatchEvent(event)
}

const chase = (lit: number) =>
  renderHook((props: { lit: number }) => useSearchlights({ current: container }, props.lit), {
    initialProps: { lit },
  })

describe('useSearchlights', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    container = document.createElement('div')
    container.innerHTML = '<b><i></i></b><b><i></i></b><b><i></i></b>'
    // jsdom lays nothing out, so every route sits in the same place.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, SIZE, SIZE)
    )
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('stops a light that finds the mouse, and sends it on once the mouse gets away', () => {
    chase(1)
    move(CENTRE + 10, CENTRE)
    wait(500)
    expect(locked()).toEqual([true, false, false])
    expect(lights()[0].parentElement!.style.animationPlayState).toBe('paused')
    expect(parseFloat(lights()[0].style.translate)).toBeGreaterThan(5)
    move(CENTRE + SIZE, CENTRE)
    wait(50)
    expect(locked()).toEqual([false, false, false])
    expect(lights()[0].parentElement!.style.animationPlayState).toBe('')
  })

  it('ignores touch', () => {
    chase(3)
    move(CENTRE, CENTRE, 'touch')
    wait(100)
    expect(locked()).toEqual([false, false, false])
  })

  it('lets go when its star is lost, while the others hold on', () => {
    const { rerender } = chase(3)
    move(CENTRE, CENTRE)
    wait(100)
    expect(locked()).toEqual([true, true, true])
    rerender({ lit: 2 })
    wait(100)
    expect(locked()).toEqual([true, true, false])
    rerender({ lit: 0 })
    expect(locked()).toEqual([false, false, false])
  })

  it('stops running once unmounted', () => {
    const { unmount } = chase(3)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
