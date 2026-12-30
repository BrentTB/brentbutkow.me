import { act, cleanup, renderHook } from '@testing-library/react'
import { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FunModeProvider } from '../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../modes/fun-mode'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { gamesSubRoutes } from '../pages/FunStuff/subpages/Games/data'
import { routePaths } from '../routes/routes.paths'
import { useWindowLink } from './useWindowLink'
import { PEER_TIMEOUT_MS } from './window-link'

class FakeChannel {
  static open: FakeChannel[] = []
  sent: { id: string; pane: unknown }[] = []
  onmessage: ((event: { data: unknown }) => void) | null = null
  constructor() {
    FakeChannel.open.push(this)
  }
  postMessage(message: { id: string; pane: unknown }) {
    this.sent.push(message)
  }
  close() {
    FakeChannel.open = FakeChannel.open.filter((channel) => channel !== this)
  }
}

const pane = {
  x: 2000,
  y: 0,
  width: 500,
  height: 500,
  frame: { x: 2000, y: 0, width: 500, height: 600 },
  measured: true,
}
const stream = () => document.querySelector('body > canvas')

function open(path: string = routePaths.home) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[path]}>
      <FunModeProvider>{children}</FunModeProvider>
    </MemoryRouter>
  )
  return renderHook(() => useWindowLink(), { wrapper })
}

const hear = (data: unknown) => act(() => FakeChannel.open[0].onmessage?.({ data }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('BroadcastChannel', FakeChannel)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    setTransform: () => {},
    clearRect: () => {},
    fillText: () => {},
  } as unknown as CanvasRenderingContext2D)
  localStorage.setItem(FUN_MODE_CLASS, 'true')
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  localStorage.clear()
})

it('draws while another window is there, and stops once it goes quiet', () => {
  open()
  expect(stream()).toBeNull()
  hear({ id: 'other', pane })
  expect(stream()).not.toBeNull()
  act(() => vi.advanceTimersByTime(PEER_TIMEOUT_MS + 100))
  expect(stream()).toBeNull()
})

it('draws nothing for the halves of a split tab left behind it in the same window', () => {
  open()
  const { screenX, screenY, outerWidth, outerHeight, innerWidth, innerHeight } = window
  const frame = { x: screenX, y: screenY, width: outerWidth, height: outerHeight }
  const half = { x: 0, y: 0, width: innerWidth / 2, height: innerHeight, frame, measured: true }
  hear({ id: 'left half', pane: half })
  hear({ id: 'right half', pane: { ...half, x: innerWidth / 2 } })
  expect(stream()).toBeNull()
})

it('says where a pointer shows the page to be, which its window alone cannot', () => {
  open()
  const last = () => FakeChannel.open[0].sent.slice(-1)[0].pane
  expect(last()).toMatchObject({ measured: false })
  window.dispatchEvent(
    new MouseEvent('pointermove', { screenX: 910, screenY: 220, clientX: 10, clientY: 20 })
  )
  act(() => vi.advanceTimersByTime(200))
  expect(last()).toMatchObject({ x: 900, y: 200, measured: true })
})

it('links on the list of games, but not over a game', () => {
  const games = `${routePaths.funStuff}${funStuffSubRoutes.games}`
  open(`${games}${gamesSubRoutes.othello}`)
  expect(FakeChannel.open).toHaveLength(0)
  open(games)
  expect(FakeChannel.open).toHaveLength(1)
})

it('says goodbye and cleans up when it ends', () => {
  const { unmount } = open()
  hear({ id: 'other', pane })
  const [channel] = FakeChannel.open
  unmount()
  expect(channel.sent[channel.sent.length - 1].pane).toBeNull()
  expect(FakeChannel.open).toEqual([])
  expect(stream()).toBeNull()
})

it('stays off in Professional mode and on pages people watch', () => {
  open(`${routePaths.funStuff}${funStuffSubRoutes.gulagSort}`)
  localStorage.clear()
  open()
  expect(FakeChannel.open).toEqual([])
})
