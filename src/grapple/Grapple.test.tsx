import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, NavigateFunction, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { gamesSubRoutes } from '../pages/FunStuff/subpages/Games/data'
import { routePaths } from '../routes/routes.paths'
import { Grapple } from './Grapple'
import { isGrappleOut, startGrapple, stopGrapple } from './grapple-store'
import { ROPE_PX } from './swing'
import { CLICK_MS, TOUCH_HOLD_MS } from './useGrapple'

let navigate: NavigateFunction
let runFrame: FrameRequestCallback = () => {}
let now = 0
const onLink = vi.fn()
const fillText = vi.fn()
const translate = vi.fn()

function Page() {
  navigate = useNavigate()
  return (
    <>
      <button onClick={onLink}>on the page</button>
      <input aria-label="field" />
    </>
  )
}

function takeOut(reduced = false) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  render(
    <MemoryRouter>
      <Page />
      <Grapple />
    </MemoryRouter>
  )
  act(startGrapple)
}

const page = () => screen.getByText('on the page')
const point = (type: string, x: number, y: number, target: Element = page(), touch = false) =>
  fireEvent(
    target,
    Object.assign(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }), {
      pointerId: 1,
      pointerType: touch ? 'touch' : 'mouse',
    })
  )
/** The hook is drawn as an x, so it is out whenever the last frame has one. */
const hookIsOut = () => {
  fillText.mockClear()
  runFrame((now += 16))
  return fillText.mock.calls.some(([text]) => text === 'x')
}
const scrollIsHeld = () => !fireEvent.touchMove(page())

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    runFrame = callback
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  const nothing = () => {}
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    setTransform: nothing,
    clearRect: nothing,
    beginPath: nothing,
    moveTo: nothing,
    lineTo: nothing,
    stroke: nothing,
    save: nothing,
    restore: nothing,
    rotate: nothing,
    arc: nothing,
    fill: nothing,
    fillText,
    translate,
  } as unknown as CanvasRenderingContext2D)
})
afterEach(() => {
  cleanup()
  act(stopGrapple)
  vi.clearAllMocks()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('hooks the ball for as long as the mouse is held', () => {
  takeOut()
  expect(hookIsOut()).toBe(false)
  point('pointerdown', 100, 100)
  expect(hookIsOut()).toBe(true)
  point('pointerup', 100, 100)
  expect(hookIsOut()).toBe(false)
})

it('leaves a plain click to the page, but not the click that ends a swing', () => {
  takeOut()
  point('pointerdown', 100, 100)
  point('pointerup', 100, 100)
  fireEvent.click(page(), { detail: 1 })
  expect(onLink).toHaveBeenCalledTimes(1)

  point('pointerdown', 100, 100)
  point('pointermove', 200, 100)
  point('pointerup', 200, 100)
  fireEvent.click(page(), { detail: 1 })
  expect(onLink).toHaveBeenCalledTimes(1)

  point('pointerdown', 100, 100)
  vi.advanceTimersByTime(CLICK_MS + 1)
  point('pointerup', 100, 100)
  fireEvent.click(page(), { detail: 1 })
  expect(onLink).toHaveBeenCalledTimes(1)
  // From the keyboard, straight after.
  fireEvent.click(page(), { detail: 0 })
  expect(onLink).toHaveBeenCalledTimes(2)
})

it('lets a quick swipe scroll, and hooks the ball once a finger rests', () => {
  takeOut()
  point('pointerdown', 100, 100, page(), true)
  point('pointermove', 100, 160, page(), true)
  vi.advanceTimersByTime(TOUCH_HOLD_MS)
  expect(hookIsOut()).toBe(false)
  expect(scrollIsHeld()).toBe(false)
  point('pointerup', 100, 160, page(), true)

  point('pointerdown', 100, 100, page(), true)
  vi.advanceTimersByTime(TOUCH_HOLD_MS)
  expect(hookIsOut()).toBe(true)
  expect(scrollIsHeld()).toBe(true)
  point('pointercancel', 100, 100, page(), true)
  expect(hookIsOut()).toBe(false)
  expect(scrollIsHeld()).toBe(false)
})

it('keeps text from being selected only while it is held', () => {
  takeOut()
  const selecting = () => document.documentElement.style.getPropertyValue('user-select')
  point('pointerdown', 100, 100)
  expect(selecting()).toBe('none')
  fireEvent.blur(window)
  expect(selecting()).toBe('')
  expect(hookIsOut()).toBe(false)
})

it('leaves fields and its own button alone', () => {
  takeOut()
  point('pointerdown', 100, 100, screen.getByLabelText('field'))
  expect(hookIsOut()).toBe(false)
  point('pointerdown', 100, 100, screen.getByRole('button', { name: 'Put it away' }))
  expect(hookIsOut()).toBe(false)
})

it('hangs the ball below the pointer under reduced motion, with no frames in between', () => {
  takeOut(true)
  runFrame = () => {
    throw new Error('nothing should animate')
  }
  point('pointerdown', 100, 100)
  point('pointermove', 300, 200)
  expect(translate).toHaveBeenLastCalledWith(300, 200 + ROPE_PX)
  point('pointerup', 300, 200)
  expect(translate).toHaveBeenLastCalledWith(300, 200 + ROPE_PX)
})

it('is put away by its button and by Escape', () => {
  takeOut()
  fireEvent.click(screen.getByRole('button', { name: 'Put it away' }))
  expect(isGrappleOut()).toBe(false)
  act(startGrapple)
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(isGrappleOut()).toBe(false)
})

it('comes along to another page, but not into a game', () => {
  takeOut()
  act(() => navigate(routePaths.projects))
  expect(isGrappleOut()).toBe(true)
  act(() => navigate(`${routePaths.funStuff}${funStuffSubRoutes.games}${gamesSubRoutes.nullSpace}`))
  expect(isGrappleOut()).toBe(false)
})
