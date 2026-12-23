import { act, cleanup, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { browsableRoutePaths } from '../../../routes/routes.meta'
import { Cheat } from '../../cheat-codes'
import { INITIAL_CHEAT_STATE } from '../../cheat-state'
import { activateCheat, updateCheatState } from '../../cheat-store'
import { renderCheatHook, stubReducedMotion } from '../render-cheat-hook'
import styles from './jetpack.module.scss'
import { FINGER_CLEARANCE } from './launch-jetpack'
import { useJetpack } from './useJetpack'

const translate = vi.fn()
/** Takes every drawing call and remembers only where the jetpack was drawn. */
const fakeContext = new Proxy({} as Record<string | symbol, unknown>, {
  get: (target, key) => (key === 'translate' ? translate : (target[key] ?? (() => {}))),
})

const canvas = () => document.querySelector('canvas')
const cursorHidden = () => document.documentElement.classList.contains(styles.flying)
const toggle = () => act(() => activateCheat(Cheat.rocketman))
const move = (clientX: number, clientY: number, pointerType: string) => {
  const event = new MouseEvent('pointermove', { clientX, clientY, bubbles: true })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  fireEvent(window, event)
}

describe('useJetpack', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    updateCheatState(() => INITIAL_CHEAT_STATE)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeContext as never)
  })
  afterEach(() => {
    cleanup()
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    translate.mockReset()
    document.body.replaceChildren()
  })

  it('swaps the real cursor out only once the mouse moves', () => {
    renderCheatHook(useJetpack)
    expect(canvas()).toBeNull()
    toggle()
    expect(canvas()).not.toBeNull()
    expect(cursorHidden()).toBe(false)
    move(200, 100, 'mouse')
    expect(cursorHidden()).toBe(true)
    act(() => vi.advanceTimersByTime(2000))
    const [x, y] = translate.mock.lastCall!
    expect(x).toBeCloseTo(200, 0)
    expect(y).toBeCloseTo(100, 0)
  })

  it('hovers above a finger and leaves the cursor alone', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    renderCheatHook(useJetpack)
    toggle()
    move(200, 300, 'touch')
    expect(cursorHidden()).toBe(false)
    expect(translate).toHaveBeenLastCalledWith(200, 300 - FINGER_CLEARANCE)
  })

  it('typed again, gives the cursor back at once and drops off the page', () => {
    renderCheatHook(useJetpack)
    toggle()
    move(200, 100, 'mouse')
    toggle()
    expect(cursorHidden()).toBe(false)
    expect(canvas()).not.toBeNull()
    act(() => vi.advanceTimersByTime(6000))
    expect(canvas()).toBeNull()
  })

  it('under reduced motion sits on the pointer without animating, and leaves at once', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    const requestFrame = vi.spyOn(window, 'requestAnimationFrame')
    renderCheatHook(useJetpack)
    toggle()
    move(200, 100, 'mouse')
    expect(translate).toHaveBeenLastCalledWith(200, 100)
    expect(requestFrame).not.toHaveBeenCalled()
    toggle()
    expect(canvas()).toBeNull()
  })

  it('gives the cursor back in Null Space', () => {
    const { goTo } = renderCheatHook(useJetpack)
    toggle()
    move(200, 100, 'mouse')
    goTo(browsableRoutePaths.find((path) => path.endsWith('/null-space'))!)
    expect(cursorHidden()).toBe(false)
  })
})
