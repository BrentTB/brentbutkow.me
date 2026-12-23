import { act, renderHook } from '@testing-library/react'
import { vi } from 'vitest'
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

/** Test helper: a page holding `html`, in place of whatever was there. */
export function showPage(html: string): HTMLElement {
  const main = document.createElement('main')
  main.innerHTML = html
  document.body.replaceChildren(main)
  return main
}

type StubAnimation = { cancel: ReturnType<typeof vi.fn>; onfinish: (() => void) | null }

/** Finishes on its own once its duration is up, as a real one does. */
export const animate = vi.fn(
  (_keyframes: Keyframe[], { duration }: { duration: number }): StubAnimation => {
    const animation: StubAnimation = { cancel: vi.fn(), onfinish: null }
    setTimeout(() => animation.onfinish?.(), duration)
    return animation
  }
)

/** Test helper: jsdom has no layout or animations, so everything gets the same visible box. */
export function stubLayout() {
  const box = new DOMRect(10, 10, 20, 20)
  animate.mockClear()
  Element.prototype.animate = animate as never
  Range.prototype.getBoundingClientRect = () => box
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box)
}

export function restoreLayout() {
  document.body.replaceChildren()
  vi.restoreAllMocks()
  Reflect.deleteProperty(Element.prototype, 'animate')
  Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect')
}
