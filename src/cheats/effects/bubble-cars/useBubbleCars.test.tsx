import { act, cleanup, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Cheat } from '../../cheat-codes'
import { INITIAL_CHEAT_STATE } from '../../cheat-state'
import { activateCheat, updateCheatState } from '../../cheat-store'
import { renderCheatHook, stubReducedMotion } from '../render-cheat-hook'
import { balloonFlight, BUBBLE_ATTRIBUTE, FLOAT_MS } from './float-away'
import { useBubbleCars } from './useBubbleCars'

type FakeAnimation = { onfinish?: () => void }

const flights: { keyframes: Keyframe[]; animation: FakeAnimation }[] = []
const page = (html: string) => {
  const main = document.body.appendChild(document.createElement('main'))
  main.innerHTML = html
  return (selector: string) => main.querySelector<HTMLElement>(selector)!
}
const floating = () => [...document.querySelectorAll(`[${BUBBLE_ATTRIBUTE}]`)]
const toggle = () => act(() => activateCheat(Cheat.bubbleCars))

describe('useBubbleCars', () => {
  beforeEach(() => {
    updateCheatState(() => INITIAL_CHEAT_STATE)
    flights.length = 0
    Element.prototype.animate = vi.fn((keyframes: Keyframe[]) => {
      const animation: FakeAnimation = {}
      flights.push({ keyframes, animation })
      return animation
    }) as never
  })
  afterEach(() => {
    cleanup()
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(Element.prototype, 'animate')
  })

  it('floats the whole button, and the button still gets its click', () => {
    const find = page('<button><b>Go</b></button>')
    const onClick = vi.fn((event: Event) => event.stopPropagation())
    find('button').addEventListener('click', onClick)
    renderCheatHook(useBubbleCars)
    toggle()
    // fireEvent returns false when something prevented the default action.
    expect(fireEvent.click(find('b'))).toBe(true)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(floating()).toEqual([find('button')])
  })

  it('does not launch something twice, and can launch it again once it is down', () => {
    const find = page('<h2>Title</h2>')
    renderCheatHook(useBubbleCars)
    toggle()
    fireEvent.click(find('h2'))
    fireEvent.click(find('h2'))
    expect(flights).toHaveLength(1)
    flights[0].animation.onfinish?.()
    expect(floating()).toEqual([])
    fireEvent.click(find('h2'))
    expect(flights).toHaveLength(2)
  })

  it('leaves fields, whatever holds them, games and the page itself on the ground', () => {
    const find = page('<form><input /></form><canvas></canvas>')
    renderCheatHook(useBubbleCars)
    toggle()
    for (const selector of ['input', 'form', 'canvas']) fireEvent.click(find(selector))
    fireEvent.click(document.querySelector('main')!)
    expect(flights).toHaveLength(0)
  })

  it('leaves big parts of the layout on the ground', () => {
    const find = page('<section>Lots</section>')
    vi.spyOn(find('section'), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, window.innerWidth, window.innerHeight)
    )
    renderCheatHook(useBubbleCars)
    toggle()
    fireEvent.click(find('section'))
    expect(flights).toHaveLength(0)
  })

  // fireEvent returns false when something prevented the default action, which here is the drag.
  it('stops selected text being dragged, which would swallow the click, until the cheat is off', () => {
    const find = page('<h1><span>T</span></h1>')
    const letter = find('span').firstChild!
    renderCheatHook(useBubbleCars)
    expect(fireEvent.dragStart(letter)).toBe(true)
    toggle()
    expect(fireEvent.dragStart(letter)).toBe(false)
    toggle()
    expect(fireEvent.dragStart(letter)).toBe(true)
  })

  it('leaves fields and things built to be dragged alone', () => {
    const find = page('<textarea></textarea><div draggable="true"><b>Drag me</b></div>')
    renderCheatHook(useBubbleCars)
    toggle()
    expect(fireEvent.dragStart(find('textarea'))).toBe(true)
    expect(fireEvent.dragStart(find('b'))).toBe(true)
  })

  it('stops when the code is typed again', () => {
    const find = page('<h2>Title</h2>')
    renderCheatHook(useBubbleCars)
    toggle()
    toggle()
    fireEvent.click(find('h2'))
    expect(flights).toHaveLength(0)
  })

  it('moves nothing under reduced motion', () => {
    vi.stubGlobal('matchMedia', stubReducedMotion(true))
    const find = page('<h2>Title</h2>')
    renderCheatHook(useBubbleCars)
    toggle()
    fireEvent.click(find('h2'))
    expect(flights).toHaveLength(1)
    expect(flights[0].keyframes.some((frame) => 'translate' in frame || 'rotate' in frame)).toBe(
      false
    )
  })
})

describe('balloonFlight', () => {
  const heights = (top: number) =>
    balloonFlight(top, () => 0.5).map(
      ({ translate }) => -parseFloat(String(translate).split(' ')[1])
    )

  it('goes up and comes back to where it started', () => {
    const path = heights(600)
    expect(Math.max(...path)).toBeGreaterThan(0)
    expect(path[0]).toBeCloseTo(0)
    expect(path.at(-1)).toBeCloseTo(0)
    expect(FLOAT_MS).toBeGreaterThan(0)
  })

  it('keeps something near the top of the window on screen', () => {
    expect(Math.max(...heights(40))).toBeLessThan(40)
  })
})
