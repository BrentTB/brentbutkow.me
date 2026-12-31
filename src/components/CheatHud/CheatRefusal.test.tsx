import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ARROW_CODES, Cheat, cheatIds, cheats, CHEATS_REFUSED } from '../../cheats/cheat-codes'
import { INITIAL_CHEAT_STATE, refuseCheat } from '../../cheats/cheat-state'
import { getCheatState, updateCheatState } from '../../cheats/cheat-store'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { isFunModeEnabled } from '../../modes/fun-mode'
import { CheatRefusal, REFUSAL_SECONDS, SECOND_MS } from './CheatRefusal'
import styles from './CheatRefusal.module.scss'

// A second at a time, so each tick renders and sets up the next.
const wait = (ms: number) => {
  for (let left = ms; left > 0; left -= SECOND_MS) {
    act(() => vi.advanceTimersByTime(Math.min(left, SECOND_MS)))
  }
}
const refuse = (cheat: Cheat | null = Cheat.tank) =>
  act(() => updateCheatState((state) => refuseCheat(state, cheat)))
const note = () => screen.getByRole('status').textContent
const REFUSAL_MS = REFUSAL_SECONDS * SECOND_MS
const count = (second: number) => `${second}/${REFUSAL_SECONDS}`
const button = () => screen.getByRole('button', { name: /fun mode/i })
const close = () => screen.getByRole('button', { name: 'Close' })

describe('CheatRefusal', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    updateCheatState(() => INITIAL_CHEAT_STATE)
    render(
      <FunModeProvider>
        <CheatRefusal />
      </FunModeProvider>
    )
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('shows when a code is turned down, then leaves', () => {
    expect(note()).toBe('')
    refuse()
    expect(note()).toContain(CHEATS_REFUSED)
    wait(REFUSAL_MS)
    expect(note()).toBe('')
  })

  it('types out the code that was turned down', () => {
    refuse(Cheat.tank)
    expect(note()).toContain(cheats[Cheat.tank].code)
    refuse(null)
    expect(note()).toContain(ARROW_CODES[0])
  })

  it('stays up for its full time after another code', () => {
    refuse()
    wait(REFUSAL_MS - 1)
    refuse()
    wait(REFUSAL_MS - 1)
    expect(note()).toContain(CHEATS_REFUSED)
  })

  it('counts up to the end, then goes', () => {
    refuse()
    for (let second = 1; second <= REFUSAL_SECONDS; second++) {
      expect(note()).toContain(count(second))
      wait(SECOND_MS)
    }
    expect(note()).toBe('')
  })

  it.each([
    ['the pointer is over it', fireEvent.mouseEnter, fireEvent.mouseLeave],
    ['it has focus', fireEvent.focus, fireEvent.blur],
  ])('holds the count while %s, then carries on', (_when, hold, release) => {
    refuse()
    wait(SECOND_MS)
    const popup = button().closest(`.${styles.popup}`)!
    hold(popup)
    wait(REFUSAL_MS * 2)
    expect(note()).toContain(count(2))
    release(popup)
    wait(SECOND_MS)
    expect(note()).toContain(count(3))
    wait(REFUSAL_MS - 2 * SECOND_MS)
    expect(note()).toBe('')
  })

  it('goes at once when it is closed, and stays in Professional mode', () => {
    refuse()
    fireEvent.click(close())
    expect(note()).toBe('')
    expect(isFunModeEnabled()).toBe(false)
  })

  it('switches to Fun mode and runs the cheat that was typed, once', () => {
    refuse(Cheat.tank)
    fireEvent.click(button())
    expect(isFunModeEnabled()).toBe(true)
    expect(getCheatState()).toMatchObject({ notice: Cheat.tank, tanks: 1, activations: 1 })
    expect(note()).toBe('')
  })

  it('runs a random cheat when it turned down the arrow code', () => {
    refuse(null)
    fireEvent.click(button())
    const { notice, activations } = getCheatState()
    expect(activations).toBe(1)
    expect(cheatIds.filter((id) => cheats[id].inArrowPool)).toContain(notice)
  })
})
