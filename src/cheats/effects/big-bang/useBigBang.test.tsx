import { act, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routePaths } from '../../../routes/routes.paths'
import { Cheat } from '../../cheat-codes'
import { INITIAL_CHEAT_STATE } from '../../cheat-state'
import { activateCheat, updateCheatState } from '../../cheat-store'
import { renderCheatHook, stubReducedMotion } from '../render-cheat-hook'
import styles from './big-bang.module.scss'
import { findDebris, MAX_WORDS } from './find-debris'
import { useBigBang } from './useBigBang'

const animate = vi.fn<(keyframes: Keyframe[]) => { cancel: ReturnType<typeof vi.fn> }>(() => ({
  cancel: vi.fn(),
}))
const page = (html: string) => {
  const main = document.body.appendChild(document.createElement('main'))
  main.innerHTML = html
  return main
}
const layers = () => document.querySelectorAll(`.${styles.layer}`)
const bang = () => act(() => activateCheat(Cheat.bigBang))

// jsdom lays nothing out, so everything gets the same visible box.
const box = new DOMRect(10, 10, 20, 20)

beforeEach(() => {
  vi.useFakeTimers()
  updateCheatState(() => INITIAL_CHEAT_STATE)
  animate.mockClear()
  Element.prototype.animate = animate as never
  Range.prototype.getBoundingClientRect = () => box
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box)
})
afterEach(() => {
  cleanup()
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(Element.prototype, 'animate')
  Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect')
})

describe('findDebris', () => {
  const texts = (html: string) => findDebris(page(html)).map(({ text }) => text)

  it('breaks headings into letters and other text into words', () => {
    expect(texts('<h1>Hi yo</h1><p>two words</p>')).toEqual(['H', 'i', 'y', 'o', 'two', 'words'])
  })

  it('keeps buttons, pictures and chips whole', () => {
    const html = '<button>Go now</button><img /><span style="border: 1px solid red">a chip</span>'
    expect(texts(html)).toEqual([null, null, null])
  })

  it('leaves fields, games and hidden text out', () => {
    expect(texts('<input /><canvas></canvas><p style="opacity: 0">secret</p>')).toEqual([])
  })

  it('uses longer runs, not more pieces, for a wall of text', () => {
    const words = Array.from({ length: MAX_WORDS * 3 }, () => 'word').join(' ')
    expect(texts(`<p>${words}</p>`).length).toBeLessThanOrEqual(MAX_WORDS)
  })
})

describe('useBigBang', () => {
  it('throws up copies, then leaves the page as it was', () => {
    const main = page('<h1>Hi</h1><a href="/projects">Projects</a>')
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
    page('<h1>Hi</h1>')
    renderCheatHook(useBigBang)
    bang()
    const first = animate.mock.results.map(({ value }) => value)
    bang()
    expect(layers()).toHaveLength(1)
    expect(first.every(({ cancel }) => cancel.mock.calls.length > 0)).toBe(true)
  })

  it('clears the debris on the way to another page, without a second blast', () => {
    page('<h1>Hi</h1>')
    const { goTo } = renderCheatHook(useBigBang)
    bang()
    goTo(routePaths.projects)
    expect(layers()).toHaveLength(0)
  })

  it('only fades under reduced motion', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    page('<h1>Hi</h1>')
    renderCheatHook(useBigBang)
    bang()
    expect(layers()).toHaveLength(0)
    expect(animate).toHaveBeenCalled()
    const frames = animate.mock.calls.flatMap(([keyframes]) => keyframes)
    expect(frames.some((frame) => 'transform' in frame)).toBe(false)
  })
})
