import { cleanup, fireEvent, renderHook } from '@testing-library/react'
import { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FunModeProvider } from '../contexts/FunModeProvider'
import { getProgress, VisitorAchievement } from '../achievements/visitor-achievements'
import { FUN_MODE_CLASS } from '../modes/fun-mode'
import { browsableRoutePaths } from '../routes/routes.meta'
import { routePaths } from '../routes/routes.paths'
import { ARROW_CODES, Cheat, cheats } from './cheat-codes'
import { INITIAL_CHEAT_STATE } from './cheat-state'
import { getCheatState, updateCheatState } from './cheat-store'
import { useCheatCodes } from './useCheatCodes'

const KEY_FOR: Record<string, string> = {
  '↑': 'ArrowUp',
  '↓': 'ArrowDown',
  '←': 'ArrowLeft',
  '→': 'ArrowRight',
}

const press = (code: string, target: Element = document.body, init: KeyboardEventInit = {}) =>
  [...code].forEach((character) =>
    fireEvent.keyDown(target, { key: KEY_FOR[character] ?? character.toLowerCase(), ...init })
  )

const listenOn = (path: string) =>
  renderHook(() => useCheatCodes(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[path]}>
        <FunModeProvider>{children}</FunModeProvider>
      </MemoryRouter>
    ),
  })

const { code } = cheats[Cheat.hesoyam]

describe('useCheatCodes', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    updateCheatState(() => INITIAL_CHEAT_STATE)
  })
  afterEach(() => {
    cleanup()
    document.body.replaceChildren()
  })

  it('activates a typed code, and again when it is typed again', () => {
    listenOn(routePaths.contact)
    press(code)
    expect(getCheatState().notice).toBe(Cheat.hesoyam)
    press(code)
    expect(getCheatState().activations).toBe(2)
  })

  it.each(ARROW_CODES)('runs one cheat for %s', (arrows) => {
    listenOn(routePaths.home)
    press(arrows)
    expect(getCheatState().activations).toBe(1)
  })

  it.each([code, ...ARROW_CODES])('turns %s down in Professional mode', (typed) => {
    localStorage.clear()
    listenOn(routePaths.home)
    press(typed)
    press(typed)
    expect(getCheatState()).toMatchObject({ activations: 0, refused: true, refusals: 2 })
    expect(getProgress().unlocked).not.toContain(VisitorAchievement.usedCheat)
  })

  it('leaves form fields alone', () => {
    listenOn(routePaths.home)
    const input = document.body.appendChild(document.createElement('input'))
    press(code, input)
    expect(getCheatState().activations).toBe(0)
  })

  it('skips shortcuts, held keys and keys a widget already used', () => {
    listenOn(routePaths.home)
    press(code, document.body, { metaKey: true })
    press(code, document.body, { repeat: true })
    const widget = document.body.appendChild(document.createElement('div'))
    widget.addEventListener('keydown', (event) => event.preventDefault())
    press(ARROW_CODES[0], widget)
    expect(getCheatState().activations).toBe(0)
  })

  it('stays off in Null Space, where letters are game keys', () => {
    const nullSpace = browsableRoutePaths.find((path) => path.endsWith('/null-space'))
    expect(nullSpace).toBeDefined()
    listenOn(nullSpace!)
    press(code)
    expect(getCheatState()).toMatchObject({ activations: 0, refusals: 0 })
  })

  it('stops listening on unmount', () => {
    listenOn(routePaths.home).unmount()
    press(code)
    expect(getCheatState().activations).toBe(0)
  })
})
