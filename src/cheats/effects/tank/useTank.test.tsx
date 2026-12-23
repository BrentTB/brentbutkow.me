import { act, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routePaths } from '../../../routes/routes.paths'
import { Cheat } from '../../cheat-codes'
import { INITIAL_CHEAT_STATE } from '../../cheat-state'
import { activateCheat, updateCheatState } from '../../cheat-store'
import debrisStyles from '../debris/debris.module.scss'
import {
  animate,
  renderCheatHook,
  restoreLayout,
  showPage,
  stubLayout,
  stubReducedMotion,
} from '../render-cheat-hook'
import { TANK_DELAY_MS } from './drive-tank'
import styles from './tank.module.scss'
import { useTank } from './useTank'

const TANK_HEIGHT = 100
const all = (className: string) => document.querySelectorAll(`.${className}`)
const typeCode = () => act(() => activateCheat(Cheat.tank))
const callTank = () => {
  typeCode()
  act(() => vi.advanceTimersByTime(TANK_DELAY_MS))
}

beforeEach(() => {
  vi.useFakeTimers()
  updateCheatState(() => INITIAL_CHEAT_STATE)
  stubLayout()
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(TANK_HEIGHT)
  // Every piece sits near the top of the window, so the view starts higher to fit the tank over them.
  vi.stubGlobal('visualViewport', { offsetTop: -TANK_HEIGHT, height: 700 })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  restoreLayout()
  vi.unstubAllGlobals()
})

describe('useTank', () => {
  it('drives one tank over copies, then leaves the page as it was', () => {
    const main = showPage('<h1>Hi</h1><a href="/projects">Projects</a>')
    const before = main.innerHTML
    renderCheatHook(useTank)
    expect(all(styles.tank)).toHaveLength(0)
    callTank()
    expect(all(styles.tank)).toHaveLength(1)
    expect(all(debrisStyles.shard)).toHaveLength(3)
    act(() => vi.runAllTimers())
    expect(all(debrisStyles.layer)).toHaveLength(0)
    expect(main.innerHTML).toBe(before)
  })

  it('copies what is inside text it hides, even out of the way', () => {
    showPage('<p>word<img /></p>')
    const image = document.querySelector('img')!
    vi.spyOn(image, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 400, 10, 10))
    renderCheatHook(useTank)
    callTank()
    expect(all(debrisStyles.shard)).toHaveLength(2)
  })

  it('never has two tanks out', () => {
    showPage('<h1>Hi</h1>')
    renderCheatHook(useTank)
    callTank()
    const first = animate.mock.results.map(({ value }) => value)
    callTank()
    expect(all(styles.tank)).toHaveLength(1)
    expect(first.every(({ cancel }) => cancel.mock.calls.length > 0)).toBe(true)
  })

  it('leaves with the page it was on', () => {
    showPage('<h1>Hi</h1>')
    const { goTo } = renderCheatHook(useTank)
    callTank()
    goTo(routePaths.projects)
    expect(all(styles.tank)).toHaveLength(0)
  })

  it('waits for the popup, and never turns up on a page opened meanwhile', () => {
    showPage('<h1>Hi</h1>')
    const { goTo } = renderCheatHook(useTank)
    typeCode()
    expect(all(styles.tank)).toHaveLength(0)
    goTo(routePaths.projects)
    act(() => vi.runAllTimers())
    expect(animate).not.toHaveBeenCalled()
  })

  it('fades in place under reduced motion', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    showPage('<h1>Hi</h1>')
    renderCheatHook(useTank)
    callTank()
    expect(all(styles.tank)).toHaveLength(1)
    expect(all(debrisStyles.shard)).toHaveLength(0)
    const frames = animate.mock.calls.flatMap(([keyframes]) => keyframes)
    expect(frames.length).toBeGreaterThan(0)
    expect(frames.some((frame) => 'transform' in frame)).toBe(false)
    act(() => vi.runAllTimers())
    expect(all(styles.tank)).toHaveLength(0)
  })
})
