import { act, cleanup, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { browsableRoutePaths } from '../../../routes/routes.meta'
import { Cheat } from '../../cheat-codes'
import { INITIAL_CHEAT_STATE } from '../../cheat-state'
import { activateCheat, updateCheatState } from '../../cheat-store'
import { renderCheatHook, stubReducedMotion } from '../render-cheat-hook'
import styles from './jetpack.module.scss'
import { BOARDING_SECONDS } from './jetpack-physics'
import { useJetpack } from './useJetpack'

const translate = vi.fn()
/** Takes every drawing call and remembers only where the jetpack was drawn. */
const fakeContext = new Proxy({} as Record<string | symbol, unknown>, {
  get: (target, key) => (key === 'translate' ? translate : (target[key] ?? (() => {}))),
})

const FRAME_MS = 20
/** Long enough to arrive and settle. */
const FLIGHT_MS = BOARDING_SECONDS * 1000 + 2000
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
    // jsdom has no layout, so the full-screen canvas reports the window's size.
    vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(window.innerWidth)
    vi.spyOn(HTMLCanvasElement.prototype, 'clientHeight', 'get').mockReturnValue(window.innerHeight)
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

  it('flies in from below to where the mouse already was, then takes over from the arrow', () => {
    renderCheatHook(useJetpack)
    move(200, 100, 'mouse')
    toggle()
    act(() => vi.advanceTimersByTime(FRAME_MS))
    const [startX, startY] = translate.mock.lastCall!
    expect(startX).toBeCloseTo(200, 0)
    expect(startY).toBeGreaterThan(window.innerHeight)
    expect(cursorHidden()).toBe(false)
    act(() => vi.advanceTimersByTime(FLIGHT_MS))
    expect(cursorHidden()).toBe(true)
    const [x, y] = translate.mock.lastCall!
    expect(x).toBeCloseTo(200, 0)
    expect(y).toBeCloseTo(100, 0)
  })

  it('waits for a mouse it has not seen, then flies to it without a jump', () => {
    renderCheatHook(useJetpack)
    toggle()
    act(() => vi.advanceTimersByTime(FLIGHT_MS))
    const [waitingX] = translate.mock.lastCall!
    expect(waitingX).toBeCloseTo(window.innerWidth / 2, 0)
    move(200, 100, 'mouse')
    act(() => vi.advanceTimersByTime(FRAME_MS))
    expect(Math.abs(translate.mock.lastCall![0] - waitingX)).toBeLessThan(20)
    expect(cursorHidden()).toBe(false)
    act(() => vi.advanceTimersByTime(FLIGHT_MS))
    expect(cursorHidden()).toBe(true)
    expect(translate.mock.lastCall![0]).toBeCloseTo(200, 0)
  })

  it('catches a mouse that never stops moving', () => {
    renderCheatHook(useJetpack)
    move(0, 100, 'mouse')
    toggle()
    for (let x = 0; x < BOARDING_SECONDS * 1000 + 100; x += FRAME_MS) {
      move(x, 100, 'mouse')
      act(() => vi.advanceTimersByTime(FRAME_MS))
    }
    expect(cursorHidden()).toBe(true)
  })

  it('flies to exactly where a finger taps, and leaves the cursor alone', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    renderCheatHook(useJetpack)
    toggle()
    move(200, 300, 'touch')
    expect(cursorHidden()).toBe(false)
    expect(translate).toHaveBeenLastCalledWith(200, 300)
  })

  it('keeps following a finger once its drag scrolls the page, which ends the pointer events', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    renderCheatHook(useJetpack)
    toggle()
    move(200, 300, 'touch')
    fireEvent(window, new Event('pointercancel'))
    fireEvent.touchMove(document.body, { touches: [{ clientX: 210, clientY: 120 }] })
    expect(translate).toHaveBeenLastCalledWith(210, 120)
    expect(cursorHidden()).toBe(false)
  })

  it('typed again, gives the cursor back at once and drops off the page', () => {
    renderCheatHook(useJetpack)
    toggle()
    move(200, 100, 'mouse')
    act(() => vi.advanceTimersByTime(FLIGHT_MS))
    expect(cursorHidden()).toBe(true)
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
    act(() => vi.advanceTimersByTime(FLIGHT_MS))
    expect(cursorHidden()).toBe(true)
    goTo(browsableRoutePaths.find((path) => path.endsWith('/null-space'))!)
    expect(cursorHidden()).toBe(false)
  })
})
