import { act, cleanup, renderHook } from '@testing-library/react'
import { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getProgress, VisitorAchievement } from '../achievements/visitor-achievements'
import { Cheat, cheats, CHEATS_REFUSED } from '../cheats/cheat-codes'
import { INITIAL_CHEAT_STATE } from '../cheats/cheat-state'
import { getCheatState, updateCheatState } from '../cheats/cheat-store'
import { FunModeProvider } from '../contexts/FunModeProvider'
import { useFunMode } from '../contexts/useFunMode'
import { isScreensaverRunning, stopScreensaver } from '../screensaver/screensaver-store'
import { jokes } from '../data/jokes'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { gamesSubRoutes } from '../pages/FunStuff/subpages/Games/data'
import { routePaths } from '../routes/routes.paths'
import { HELP, NEEDS_SCREEN } from './dev-console'
import { useDevConsole } from './useDevConsole'

const nullSpace = `${routePaths.funStuff}${funStuffSubRoutes.games}${gamesSubRoutes.nullSpace}`
const { code } = cheats[Cheat.hesoyam]

function open(path: string = routePaths.home) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[path]}>
      <FunModeProvider>{children}</FunModeProvider>
    </MemoryRouter>
  )
  return renderHook(
    () => {
      useDevConsole()
      return { location: useLocation(), funMode: useFunMode() }
    },
    { wrapper }
  )
}

function call<T>(run: (brent: NonNullable<typeof window.brent>) => T): T {
  let result!: T
  act(() => {
    result = run(window.brent!)
  })
  return result
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  updateCheatState(() => INITIAL_CHEAT_STATE)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('useDevConsole', () => {
  it('greets once, however often the app mounts, and leaves nothing behind', () => {
    open().unmount()
    expect(window.brent).toBeUndefined()
    open()
    expect(console.log).toHaveBeenCalledTimes(1)
  })

  it('lists every command in help', () => {
    open()
    const names = Object.keys(window.brent!).filter((name) => name !== 'help')
    for (const name of names) expect(HELP).toContain(`brent.${name}(`)
  })

  it('hire opens the contact page', () => {
    const { result } = open()
    call((brent) => brent.hire())
    expect(result.current.location.pathname).toBe(routePaths.contact)
  })

  it('cv downloads the CV and earns its trophy', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    open()
    call((brent) => brent.cv())
    expect(click).toHaveBeenCalledTimes(1)
    expect(getProgress().unlocked).toContain(VisitorAchievement.downloadedCv)
  })

  it('keeps the racier jokes out of Professional mode', () => {
    open()
    const told = jokes.map(() => call((brent) => brent.joke()))
    const racy = jokes.filter(({ funMode }) => funMode).map(({ joke }) => joke)
    expect(told.filter((joke) => racy.includes(joke))).toEqual([])
  })

  it('refuses a cheat in Professional, and runs it after fun()', () => {
    const { result } = open()
    expect(call((brent) => brent.cheat(code))).toContain(CHEATS_REFUSED)
    expect(getCheatState()).toEqual(INITIAL_CHEAT_STATE)
    call((brent) => brent.fun())
    expect(result.current.funMode.isFunMode).toBe(true)
    call((brent) => brent.cheat(code.toLowerCase()))
    expect(getCheatState()).not.toEqual(INITIAL_CHEAT_STATE)
  })

  it('runs no cheat in Null Space, or for anything that is not a code', () => {
    open(nullSpace)
    call((brent) => brent.fun())
    for (const input of [code, 'nope', 42, undefined]) call((brent) => brent.cheat(input))
    expect(getCheatState()).toEqual(INITIAL_CHEAT_STATE)
  })

  it('starts long answers on a line of their own, so Firefox keeps them lined up', () => {
    open()
    expect(HELP).toMatch(/^\n/)
    expect(call((brent) => brent.terminal('tree'))).toMatch(/^\n/)
    expect(call((brent) => brent.terminal('echo hi'))).toBe('hi')
  })

  it('lines up every explanation in help', () => {
    const starts = HELP.trim()
      .split('\n')
      .map((line) => line.search(/(?<= {2})\S/))
    expect(new Set(starts).size).toBe(1)
  })
})

describe('brent.terminal', () => {
  it('goes where the command says, from any page', () => {
    const { result } = open(routePaths.contact)
    call((brent) => brent.terminal('cd projects'))
    expect(result.current.location.pathname).toBe(routePaths.projects)
    call((brent) => brent.terminal('cd ~'))
    expect(result.current.location.pathname).toBe(routePaths.home)
    expect(getProgress().unlocked).toContain(VisitorAchievement.usedTerminal)
  })

  it('reaches the rest of the site, like the screensaver', () => {
    open()
    call((brent) => brent.terminal('screensaver'))
    expect(isScreensaverRunning()).toBe(true)
    act(stopScreensaver)
  })

  it.each(['sl', 'cmatrix', 'matrix', 'fullscreen', 'fs', 'clear', 'exit'])(
    'says %s needs the real terminal',
    (command) => {
      open()
      expect(call((brent) => brent.terminal(command))).toBe(NEEDS_SCREEN)
    }
  )

  it('runs a chain, reading what follows `fun` in the new mode, and stops at a failure', () => {
    const { result } = open()
    call((brent) => brent.terminal(`fun && ${code} && cd narnia && cd contact`))
    expect(result.current.funMode.isFunMode).toBe(true)
    expect(getCheatState()).not.toEqual(INITIAL_CHEAT_STATE)
    expect(result.current.location.pathname).toBe(routePaths.home)
    call((brent) => brent.terminal('fun && fun'))
    expect(result.current.funMode.isFunMode).toBe(true)
  })

  it('runs no cheat in Professional mode or Null Space, and nothing that is not text', () => {
    open(nullSpace)
    expect(call((brent) => brent.terminal(code))).toContain(CHEATS_REFUSED)
    call((brent) => brent.fun())
    call((brent) => brent.terminal(code))
    call((brent) => brent.terminal('loadshedding 4'))
    expect(getCheatState()).toEqual(INITIAL_CHEAT_STATE)
    for (const input of [42, undefined, null]) {
      expect(call((brent) => brent.terminal(input))).toContain('It needs a command')
    }
  })
})
