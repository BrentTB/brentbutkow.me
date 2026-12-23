import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Cheat, cheats } from '../../cheats/cheat-codes'
import { CHEAT_ARMOUR, FULL_STAT, INITIAL_CHEAT_STATE, MAX_STARS } from '../../cheats/cheat-state'
import { activateCheat, getCheatState, updateCheatState } from '../../cheats/cheat-store'
import { COUNT_UP_MS } from '../../cheats/useCountUp'
import { FUN_MODE_CLASS } from '../../modes/fun-mode'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { CheatHud, HUD_MS, NOTICE_MS, SECOND_LIGHT_STARS, STAR_MS } from './CheatHud'
import styles from './CheatHud.module.scss'

const renderHud = () =>
  render(
    <MemoryRouter>
      <FunModeProvider>
        <CheatHud />
      </FunModeProvider>
    </MemoryRouter>
  )

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('CheatHud', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    updateCheatState(() => INITIAL_CHEAT_STATE)
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('shows nothing until a cheat is used', () => {
    const { container } = renderHud()
    expect(container.textContent).toBe('')
  })

  it('names the cheat in the popup, then clears it', () => {
    renderHud()
    act(() => activateCheat(Cheat.hesoyam))
    expect(screen.getByRole('status').textContent).toContain(cheats[Cheat.hesoyam].code)
    wait(NOTICE_MS)
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('says so when a cheat is switched off', () => {
    renderHud()
    act(() => activateCheat(Cheat.rocketman))
    expect(screen.getByText('Cheat activated')).toBeTruthy()
    act(() => activateCheat(Cheat.rocketman))
    expect(screen.getByText('Cheat deactivated')).toBeTruthy()
  })

  it('restarts the popup timer when the same cheat is used again', () => {
    renderHud()
    act(() => activateCheat(Cheat.hesoyam))
    wait(NOTICE_MS - 1)
    act(() => activateCheat(Cheat.hesoyam))
    wait(NOTICE_MS - 1)
    expect(screen.getByRole('status').textContent).not.toBe('')
  })

  it('drops the wanted level a star at a time, then hides the HUD', () => {
    const { container } = renderHud()
    act(() => activateCheat(Cheat.bringItOn))
    const lit = () => container.querySelectorAll(`.${styles.lit}`).length
    expect(lit()).toBe(MAX_STARS)
    wait(STAR_MS)
    expect(lit()).toBe(MAX_STARS - 1)
    for (let star = 1; star < MAX_STARS; star++) wait(STAR_MS)
    expect(lit()).toBe(0)
    expect(getCheatState().hudVisible).toBe(true)
    wait(HUD_MS)
    expect(getCheatState().hudVisible).toBe(false)
  })

  it('fills the health and armour bars to their new levels', () => {
    const { container } = renderHud()
    act(() => activateCheat(Cheat.hesoyam))
    const fills = () =>
      [...container.querySelectorAll<HTMLElement>(`.${styles.fill}`)].map(
        (fill) => fill.style.transform
      )
    const scaled = (...levels: number[]) => levels.map((level) => `scaleX(${level / FULL_STAT})`)
    expect(fills()).toEqual(scaled(INITIAL_CHEAT_STATE.armour, INITIAL_CHEAT_STATE.health))
    wait(COUNT_UP_MS + 50)
    expect(fills()).toEqual(scaled(CHEAT_ARMOUR, FULL_STAT))
  })

  it('sweeps searchlights in Fun mode, the second only while the wanted level is high', () => {
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    const { container } = renderHud()
    const spots = () => container.querySelectorAll(`.${styles.spot}`).length
    act(() => activateCheat(Cheat.bringItOn))
    expect(spots()).toBe(2)
    for (let stars = MAX_STARS; stars >= SECOND_LIGHT_STARS; stars--) wait(STAR_MS)
    expect(getCheatState().stars).toBe(SECOND_LIGHT_STARS - 1)
    expect(spots()).toBe(1)
  })

  it('has no searchlight in Professional mode', () => {
    const { container } = renderHud()
    act(() => activateCheat(Cheat.bringItOn))
    expect(container.querySelector(`.${styles.lights}`)).not.toBeNull()
    expect(container.querySelector(`.${styles.spot}`)).toBeNull()
  })
})
