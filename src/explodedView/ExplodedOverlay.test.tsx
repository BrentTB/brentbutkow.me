import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { explodePage, isPageExploded, rebuildPage } from './exploded-store'
import { ExplodedOverlay } from './ExplodedOverlay'
import { FOLD_MS } from './ExplodedView'

const PAGE_BUTTON = 'on the page'
const CLOSE = 'Put it back together'

function Page() {
  const navigate = useNavigate()
  return <button onClick={() => navigate('/other')}>{PAGE_BUTTON}</button>
}

const reduceMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))

async function explode() {
  render(
    <MemoryRouter>
      <Page />
      <ExplodedOverlay />
    </MemoryRouter>
  )
  screen.getByText(PAGE_BUTTON).focus()
  act(explodePage)
  await screen.findByRole('dialog')
}
const scene = () => document.querySelector<HTMLElement>('[style*="rotateY"]')

beforeEach(() => {
  reduceMotion(false)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 50))
})
afterEach(() => {
  cleanup()
  act(rebuildPage)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('starts on its own button, not on a copy of one from the page, and gives focus back', async () => {
  await explode()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: CLOSE }))
  vi.useFakeTimers()
  fireEvent.keyDown(window, { key: 'Escape' })
  act(() => vi.advanceTimersByTime(FOLD_MS))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(screen.getByText(PAGE_BUTTON))
})

it('folds the page back together before it goes', async () => {
  await explode()
  expect(scene()).not.toBeNull()
  vi.useFakeTimers()
  fireEvent.click(screen.getByRole('button', { name: CLOSE }))
  expect(scene()).toBeNull()
  expect(isPageExploded()).toBe(true)
  act(() => vi.advanceTimersByTime(FOLD_MS))
  expect(isPageExploded()).toBe(false)
})

it('goes at once under reduced motion', async () => {
  reduceMotion(true)
  await explode()
  fireEvent.click(screen.getByRole('button', { name: CLOSE }))
  expect(isPageExploded()).toBe(false)
})

it('copies what was added to the page as it was set off, like the command in the terminal', async () => {
  function Terminal() {
    const [lines, setLines] = useState(0)
    const run = () => {
      setLines(lines + 1)
      explodePage()
    }
    return (
      <>
        <button onClick={run}>run</button>
        {lines > 0 && <button>line {lines}</button>}
      </>
    )
  }
  render(
    <MemoryRouter>
      <Terminal />
      <ExplodedOverlay />
    </MemoryRouter>
  )
  // Twice, since the first time the view also has to load.
  for (const line of ['line 1', 'line 2']) {
    fireEvent.click(screen.getByText('run'))
    await screen.findByRole('dialog')
    expect(scene()!.textContent).toContain(line)
    act(rebuildPage)
  }
})

it('turns with a drag and with the arrow keys, and spreads with the wheel', async () => {
  await explode()
  const stage = scene()!.parentElement!
  const transform = () => scene()!.style.transform
  const opening = transform()
  const at = (type: string, x: number) =>
    fireEvent(stage, new MouseEvent(type, { clientX: x, clientY: 0, bubbles: true }))
  at('pointerdown', 0)
  at('pointermove', 50)
  at('pointerup', 50)
  const dragged = transform()
  expect(dragged).not.toBe(opening)
  at('pointermove', 90)
  expect(transform()).toBe(dragged)
  fireEvent.keyDown(window, { key: 'ArrowLeft' })
  expect(transform()).not.toBe(dragged)

  const depths = () =>
    [...scene()!.children].map((layer) => (layer as HTMLElement).style.transform).join()
  const before = depths()
  fireEvent.wheel(stage, { deltaY: -200 })
  expect(depths()).not.toBe(before)
})

it('holds the page still, and closes when the page changes', async () => {
  await explode()
  const { style } = document.documentElement
  expect(style.overflow).toBe('hidden')
  fireEvent.click(screen.getAllByText(PAGE_BUTTON)[0])
  expect(isPageExploded()).toBe(false)
  expect(style.overflow).toBe('')
})
