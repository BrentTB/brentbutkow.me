import { act, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routePaths } from '../../../routes/routes.paths'
import { Cheat } from '../../cheat-codes'
import { INITIAL_CHEAT_STATE } from '../../cheat-state'
import { activateCheat, updateCheatState } from '../../cheat-store'
import {
  animate,
  renderCheatHook,
  restoreLayout,
  showPage,
  stubLayout,
  stubReducedMotion,
} from '../render-cheat-hook'
import styles from '../debris/debris.module.scss'
import { useBigBang } from './useBigBang'

const layers = () => document.querySelectorAll(`.${styles.layer}`)
const bang = () => act(() => activateCheat(Cheat.bigBang))

beforeEach(() => {
  vi.useFakeTimers()
  updateCheatState(() => INITIAL_CHEAT_STATE)
  stubLayout()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  restoreLayout()
  vi.unstubAllGlobals()
})

describe('useBigBang', () => {
  it('throws up copies, then leaves the page as it was', () => {
    const main = showPage('<h1>Hi</h1><a href="/projects">Projects</a>')
    const before = main.innerHTML
    renderCheatHook(useBigBang)
    expect(layers()).toHaveLength(0)
    bang()
    expect(layers()).toHaveLength(1)
    expect(layers()[0].getAttribute('aria-hidden')).toBe('true')
    expect(layers()[0].querySelectorAll(`.${styles.shard}`)).toHaveLength(3)
    act(() => vi.runAllTimers())
    expect(layers()).toHaveLength(0)
    expect(main.innerHTML).toBe(before)
  })

  it('starts over when typed again before the page is back', () => {
    showPage('<h1>Hi</h1>')
    renderCheatHook(useBigBang)
    bang()
    const first = animate.mock.results.map(({ value }) => value)
    bang()
    expect(layers()).toHaveLength(1)
    expect(first.every(({ cancel }) => cancel.mock.calls.length > 0)).toBe(true)
  })

  it('clears the debris on the way to another page, without a second blast', () => {
    showPage('<h1>Hi</h1>')
    const { goTo } = renderCheatHook(useBigBang)
    bang()
    goTo(routePaths.projects)
    expect(layers()).toHaveLength(0)
  })

  it('only fades under reduced motion', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    showPage('<h1>Hi</h1>')
    renderCheatHook(useBigBang)
    bang()
    expect(layers()).toHaveLength(0)
    expect(animate).toHaveBeenCalled()
    const frames = animate.mock.calls.flatMap(([keyframes]) => keyframes)
    expect(frames.some((frame) => 'transform' in frame)).toBe(false)
  })
})
