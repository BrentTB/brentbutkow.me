import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seededRng } from '../../utils/rng'
import { Difficulty, Personality, chooseMove } from './engine/bots'
import { BotRequest } from './engine/bot-protocol'
import { createGame } from './engine/game'
import { FULL_TABLE } from './engine/board'
import { toWire } from './engine/wire'
import { BOT_PAUSE_MS, useBotTurn } from './useBotTurn'

const game = createGame()
const SEED = 5
const style = { personality: Personality.sprawler, difficulty: Difficulty.intermediate }
const expected = chooseMove(game, 0, style, seededRng(SEED))

const start = (personality: Personality | null = style.personality) => {
  const play = vi.fn()
  const hook = renderHook(
    (props: { personality: Personality | null }) =>
      useBotTurn({ game, difficulty: style.difficulty, seed: SEED, play, ...props }),
    { initialProps: { personality } }
  )
  return { play, ...hook }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useBotTurn', () => {
  it('plays the seeded choice after a pause, without a worker', () => {
    const { play } = start()
    act(() => vi.advanceTimersByTime(BOT_PAUSE_MS - 1))
    expect(play).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(play).toHaveBeenCalledExactlyOnceWith(expected)
  })

  it('does nothing on a person’s turn', () => {
    const { play } = start(null)
    act(() => vi.advanceTimersByTime(BOT_PAUSE_MS * 2))
    expect(play).not.toHaveBeenCalled()
  })

  it('drops the move if the turn is taken back while it thinks', () => {
    const { play, rerender } = start()
    act(() => vi.advanceTimersByTime(BOT_PAUSE_MS / 2))
    rerender({ personality: null })
    act(() => vi.advanceTimersByTime(BOT_PAUSE_MS * 2))
    expect(play).not.toHaveBeenCalled()
  })

  describe('with a worker', () => {
    class FakeWorker {
      static last: FakeWorker
      posted: BotRequest[] = []
      terminate = vi.fn()
      onmessage: ((event: MessageEvent<unknown>) => void) | null = null
      onerror: (() => void) | null = null
      constructor() {
        FakeWorker.last = this
      }
      postMessage(message: BotRequest) {
        this.posted.push(message)
      }
    }
    beforeEach(() => vi.stubGlobal('Worker', FakeWorker))

    it('plays what the worker answers, and stops it on unmount', async () => {
      const { play, unmount } = start()
      const [request] = FakeWorker.last.posted
      expect(request).toMatchObject({ seat: 0, style, seed: SEED })
      const answer = { orientation: 0, cell: 0 }
      FakeWorker.last.onmessage?.(
        new MessageEvent('message', { data: { id: request.id, move: toWire(FULL_TABLE, answer) } })
      )
      await act(() => vi.advanceTimersByTimeAsync(BOT_PAUSE_MS))
      expect(play).toHaveBeenCalledExactlyOnceWith(answer)
      unmount()
      expect(FakeWorker.last.terminate).toHaveBeenCalled()
    })

    it('does not ask a crashed worker again', async () => {
      const { play, rerender } = start()
      FakeWorker.last.onerror?.()
      await act(() => vi.advanceTimersByTimeAsync(BOT_PAUSE_MS))
      rerender({ personality: null })
      rerender({ personality: style.personality })
      await act(() => vi.advanceTimersByTimeAsync(BOT_PAUSE_MS))
      expect(play).toHaveBeenCalledTimes(2)
      expect(FakeWorker.last.posted).toHaveLength(1)
    })

    it('thinks on the page instead when the worker crashes', async () => {
      const { play } = start()
      FakeWorker.last.onerror?.()
      await act(() => vi.advanceTimersByTimeAsync(BOT_PAUSE_MS))
      expect(play).toHaveBeenCalledExactlyOnceWith(expected)
    })
  })
})
