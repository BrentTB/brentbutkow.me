import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Cheat, cheats, LOAD_SHEDDING_REFUSED } from '../cheats/cheat-codes'
import { INITIAL_CHEAT_STATE } from '../cheats/cheat-state'
import { getCheatState, updateCheatState } from '../cheats/cheat-store'
import { CheatHud } from '../components/CheatHud/CheatHud'
import { FunModeProvider } from '../contexts/FunModeProvider'
import { useFunMode } from '../contexts/useFunMode'
import { FUN_MODE_CLASS } from '../modes/fun-mode'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { gamesSubRoutes } from '../pages/FunStuff/subpages/Games/data'
import { routePaths } from '../routes/routes.paths'
import {
  breakersDown,
  DEFAULT_STAGE,
  FLICKER_MS,
  formatCountdown,
  MS_PER_STAGE,
} from './load-shedding'
import styles from './LoadShedding.module.scss'
import { LoadShedding } from './LoadShedding'
import { endLoadShedding, startLoadShedding } from './outage-store'

const nullSpace = `${routePaths.funStuff}${funStuffSubRoutes.games}${gamesSubRoutes.nullSpace}`
const GENERATOR = 'Start the generator'

function Flip() {
  const { isFunMode, setIsFunMode } = useFunMode()
  return <button onClick={() => setIsFunMode(!isFunMode)}>flip</button>
}

const show = (path: string = routePaths.home) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <FunModeProvider>
        <CheatHud />
        <LoadShedding />
        <Flip />
      </FunModeProvider>
    </MemoryRouter>
  )

const type = (code: string) =>
  [...code].forEach((key) => fireEvent.keyDown(document.body, { key: key.toLowerCase() }))

const announced = () => screen.getAllByRole('status').map(({ textContent }) => textContent)

const dark = () => document.querySelector(`.${styles.dark}`)
const isReturning = () => dark()?.classList.contains(styles.returning)

const generator = () => screen.queryByRole('button', { name: GENERATOR })

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.setItem(FUN_MODE_CLASS, 'true')
})
afterEach(() => {
  cleanup()
  updateCheatState(() => INITIAL_CHEAT_STATE)
  vi.useRealTimers()
  localStorage.clear()
})

it('never starts by itself', () => {
  show()
  act(() => vi.advanceTimersByTime(60 * 60 * 1000))
  expect(generator()).toBeNull()
})

it('starts when ESKOM is typed, and ends when it is typed again', () => {
  show()
  type(cheats[Cheat.eskom].code)
  expect(announced()).toContain(`Stage ${DEFAULT_STAGE} load shedding`)
  type(cheats[Cheat.eskom].code)
  expect(generator()).toBeNull()
})

it('looks nothing like a cheat: no popup, health or money, and its own refusal', () => {
  show()
  type(cheats[Cheat.eskom].code)
  const { hudVisible, notice, activations } = getCheatState()
  expect([hudVisible, notice, activations]).toEqual([false, null, 0])
  cleanup()
  localStorage.clear()
  show()
  type(cheats[Cheat.eskom].code)
  expect(screen.getByText(LOAD_SHEDDING_REFUSED)).toBeTruthy()
  expect(document.body.textContent).not.toMatch(/cheat/i)
})

it('does nothing in Professional mode or Null Space', () => {
  localStorage.clear()
  show()
  type(cheats[Cheat.eskom].code)
  expect(getCheatState().outage).toBeNull()
  cleanup()
  localStorage.setItem(FUN_MODE_CLASS, 'true')
  show(nullSpace)
  type(cheats[Cheat.eskom].code)
  expect(getCheatState().outage).toBeNull()
  act(() => startLoadShedding(2))
  expect(generator()).toBeNull()
})

it('ends on a switch to Professional mode', () => {
  show()
  act(() => startLoadShedding(8))
  expect(generator()).not.toBeNull()
  fireEvent.click(screen.getByText('flip'))
  expect(getCheatState().outage).toBeNull()
  expect(generator()).toBeNull()
  expect(dark()).toBeNull()
})

it('gives the stage, and ends when it says it will', () => {
  show()
  act(() => startLoadShedding(2))
  expect(announced()).toContain('Stage 2 load shedding')
  act(() => vi.advanceTimersByTime(2 * MS_PER_STAGE - 1000))
  expect(generator()).not.toBeNull()
  act(() => vi.advanceTimersByTime(1000))
  expect(generator()).toBeNull()
})

it('points the torch at the pointer', () => {
  const { container } = show()
  act(() => startLoadShedding(1))
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: 12, clientY: 34 }))
  const dark = container.querySelector<HTMLElement>('[style*="--x"]')!
  expect(dark.style.getPropertyValue('--x')).toBe('12px')
  expect(dark.style.getPropertyValue('--y')).toBe('34px')
})

it('ends early with the generator', () => {
  show()
  act(() => startLoadShedding(8))
  fireEvent.click(generator()!)
  expect(getCheatState().outage).toBeNull()
})

it.each([
  ['the generator starts', () => fireEvent.click(generator()!)],
  ['the time is up', () => act(() => vi.advanceTimersByTime(MS_PER_STAGE))],
  ['ESKOM is typed again', () => type(cheats[Cheat.eskom].code)],
  ['the terminal ends it', () => act(endLoadShedding)],
])('flickers the lights back on when %s', (_when, end) => {
  show()
  act(() => startLoadShedding(1))
  expect(isReturning()).toBe(false)
  end()
  expect(generator()).toBeNull()
  expect(isReturning()).toBe(true)
  act(() => vi.advanceTimersByTime(FLICKER_MS))
  expect(dark()).toBeNull()
})

it('goes dark again if a new outage starts while the lights flicker on', () => {
  show()
  act(() => startLoadShedding(1))
  act(endLoadShedding)
  act(() => startLoadShedding(2))
  act(() => vi.advanceTimersByTime(FLICKER_MS))
  expect(isReturning()).toBe(false)
  expect(generator()).not.toBeNull()
})

it('puts a breaker back up for each stage worth of time', () => {
  expect(breakersDown(3 * MS_PER_STAGE)).toBe(3)
  expect(breakersDown(2 * MS_PER_STAGE + 1)).toBe(3)
  expect(breakersDown(-1)).toBe(0)
})

it('counts down in minutes and seconds', () => {
  expect(formatCountdown(65_000)).toBe('1:05')
  expect(formatCountdown(-5)).toBe('0:00')
})
