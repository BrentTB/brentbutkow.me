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
import { jokes } from '../data/jokes'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { gamesSubRoutes } from '../pages/FunStuff/subpages/Games/data'
import { routePaths } from '../routes/routes.paths'
import { HELP } from './dev-console'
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
})
