import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { doors, mazeCopy, START } from './data'
import { closeMaze, isMazeOpen, openMaze } from './maze-store'
import { MazeOverlay } from './MazeOverlay'

let runFrame: FrameRequestCallback = () => {}
let now = 0

const Path = () => <span data-testid="path">{useLocation().pathname}</span>

async function open(reduced: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  render(
    <MemoryRouter>
      <Path />
      <MazeOverlay />
    </MemoryRouter>
  )
  act(openMaze)
  await screen.findByRole('dialog')
}

const frames = (count: number) =>
  act(() => {
    for (let i = 0; i < count; i++) runFrame((now += 16))
  })
const press = (key: string) => fireEvent.keyDown(window, { key })
const place = () => document.querySelector('[role="dialog"] g')!.getAttribute('transform')
const AT_START = `translate(${START.x} ${START.y}) rotate(${START.angle})`

/** The way from the start to the Projects door, in single steps. */
const TO_PROJECTS = [
  ...Array(6).fill('ArrowUp'),
  ...Array(2).fill('ArrowRight'),
  ...Array(4).fill('ArrowUp'),
  ...Array(2).fill('ArrowLeft'),
  ...Array(8).fill('ArrowUp'),
]

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    runFrame = callback
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    setTransform: () => {},
    clearRect: () => {},
    fillText: () => {},
    measureText: () => ({ width: 8 }),
  } as unknown as CanvasRenderingContext2D)
})
afterEach(() => {
  cleanup()
  act(closeMaze)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('walks while a key is held, and stops when it is let go or the window loses focus', async () => {
  await open(false)
  expect(place()).toBe(AT_START)
  press('w')
  frames(10)
  const walked = place()
  expect(walked).not.toBe(AT_START)
  fireEvent.keyUp(window, { key: 'w' })
  frames(10)
  expect(place()).toBe(walked)
  press('w')
  fireEvent.blur(window)
  frames(10)
  expect(place()).toBe(walked)
})

it('jumps a step at a time under reduced motion, with no frames in between', async () => {
  await open(true)
  press('ArrowUp')
  expect(place()).toBe(`translate(${START.x + 0.5} ${START.y}) rotate(0)`)
})

it('says which page is behind a door, and Enter goes there', async () => {
  await open(true)
  press('Enter')
  expect(isMazeOpen()).toBe(true)
  TO_PROJECTS.forEach(press)
  expect(
    within(screen.getByRole('status')).getByRole('button', { name: mazeCopy.open(doors.P.label) })
  ).toBeTruthy()
  press('Enter')
  expect(screen.getByTestId('path').textContent).toBe(doors.P.path)
  expect(isMazeOpen()).toBe(false)
})

it('leaves Enter to a button that has focus', async () => {
  await open(true)
  TO_PROJECTS.forEach(press)
  fireEvent.keyDown(screen.getByRole('button', { name: mazeCopy.leave }), { key: 'Enter' })
  expect(screen.getByTestId('path').textContent).toBe('/')
})

it('walks with the buttons: held by a finger, or a step for a keyboard', async () => {
  await open(false)
  const forward = document.querySelector('[aria-label="Walk forward"]')!
  fireEvent.pointerDown(forward)
  frames(5)
  const held = place()
  expect(held).not.toBe(AT_START)
  fireEvent.pointerUp(forward)
  frames(5)
  expect(place()).toBe(held)
  fireEvent.click(forward, { detail: 1 })
  expect(place()).toBe(held)
  fireEvent.click(forward, { detail: 0 })
  expect(place()).not.toBe(held)
})

it('closes with Escape', async () => {
  await open(false)
  press('Escape')
  expect(isMazeOpen()).toBe(false)
})
