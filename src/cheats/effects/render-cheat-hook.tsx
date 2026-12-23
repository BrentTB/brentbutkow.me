import { act, renderHook } from '@testing-library/react'
import { NavigateFunction, MemoryRouter, useNavigate } from 'react-router-dom'
import { routePaths } from '../../routes/routes.paths'

/** Test helper: runs a cheat's hook inside a router and returns ways to navigate and unmount it. */
export function renderCheatHook(useCheat: () => void, path: string = routePaths.home) {
  const { result, unmount } = renderHook<NavigateFunction, unknown>(
    () => {
      useCheat()
      return useNavigate()
    },
    { wrapper: ({ children }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter> }
  )
  return { goTo: (to: string) => act(() => void result.current(to)), unmount }
}

export const stubReducedMotion = (matches: boolean) => () => ({
  matches,
  addEventListener: () => {},
  removeEventListener: () => {},
})
