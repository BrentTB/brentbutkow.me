import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { THINKING_TIME_MS, useComputerTurn } from './useComputerTurn'
import { Board, BoardSize, Difficulty, Player } from './othello.types'
import { createBoard, legalMoves } from './engine/board'
import { seededRng } from '../../utils/rng'
import { SearchWorker, createSearchWorker } from './engine/search-worker-client'
import * as search from './engine/search'

vi.mock('./engine/search-worker-client', () => ({ createSearchWorker: vi.fn(() => null) }))

type Props = Parameters<typeof useComputerTurn>[0]
type SpiedProps = Omit<Props, 'play' | 'pass'> & {
  play: Mock<(cell: number) => void>
  pass: Mock<() => void>
}

const base = (overrides: Partial<Omit<Props, 'play' | 'pass'>> = {}): SpiedProps => ({
  board: createBoard(BoardSize.standard),
  computer: Player.light as Player | null,
  currentPlayer: Player.light as Player,
  difficulty: Difficulty.beginner as Difficulty,
  finished: false,
  rng: seededRng(1),
  flipCascadeMs: 0,
  ...overrides,
  play: vi.fn<(cell: number) => void>(),
  pass: vi.fn<() => void>(),
})

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useComputerTurn', () => {
  it('plays after the thinking pause when it is the computer to move', () => {
    const props = base()
    renderHook(() => useComputerTurn(props))
    expect(props.play).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS))
    expect(props.play).toHaveBeenCalledTimes(1)
  })

  /**
   * The hard tier's search runs in a worker. On the main thread it held the page for most of a second,
   * so the flip cascade of the player's move froze until the computer had already replied.
   */
  it('hands the hard search to a worker, not the main thread', async () => {
    const find = vi.fn<SearchWorker['find']>(() => Promise.resolve(19))
    const dispose = vi.fn()
    vi.mocked(createSearchWorker).mockReturnValue({ find, dispose })
    const searchSpy = vi.spyOn(search, 'findBestMove')
    const props = base({ difficulty: Difficulty.hard })
    const { unmount } = renderHook(() => useComputerTurn(props))

    expect(find).toHaveBeenCalledTimes(1)
    expect(searchSpy).not.toHaveBeenCalled()
    await act(async () => {
      await Promise.resolve()
      vi.advanceTimersByTime(THINKING_TIME_MS)
    })
    expect(props.play).toHaveBeenCalledWith(19)

    unmount()
    expect(dispose).toHaveBeenCalled()
    searchSpy.mockRestore()
  })

  it('searches on the main thread when the worker fails', async () => {
    vi.mocked(createSearchWorker).mockReturnValue({
      find: () => Promise.reject(new Error('boom')),
      dispose: vi.fn(),
    })
    // Fake timers freeze the clock the search budgets by, so the search itself is stood in for.
    const props = base({ difficulty: Difficulty.hard })
    const move = legalMoves(props.board, Player.light)[0]
    const searchSpy = vi
      .spyOn(search, 'findBestMove')
      .mockReturnValue({ move, score: 0, depth: 1, nodes: 0 })
    renderHook(() => useComputerTurn(props))
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
      vi.advanceTimersByTime(THINKING_TIME_MS)
    })
    expect(searchSpy).toHaveBeenCalled()
    expect(props.play).toHaveBeenCalledWith(move)
    searchSpy.mockRestore()
  })

  it('drops a worker whose search is abandoned mid-think', () => {
    const dispose = vi.fn()
    vi.mocked(createSearchWorker).mockReturnValue({
      find: () => new Promise(() => {}),
      dispose,
    })
    const props = base({ difficulty: Difficulty.hard })
    const { rerender } = renderHook((p: SpiedProps) => useComputerTurn(p), { initialProps: props })
    act(() => rerender({ ...props, currentPlayer: Player.dark }))
    expect(dispose).toHaveBeenCalledTimes(1)
    expect(props.play).not.toHaveBeenCalled()
  })

  /**
   * On slow flips a long capture outlasts the thinking pause. Replying then re-captured discs that were
   * still turning, so they skipped their flip and snapped over at the end.
   */
  it('waits for the flip cascade when it outlasts the thinking pause', () => {
    const cascade = THINKING_TIME_MS + 600
    const props = base({ flipCascadeMs: cascade })
    renderHook(() => useComputerTurn(props))
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS))
    expect(props.play).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(cascade - THINKING_TIME_MS))
    expect(props.play).toHaveBeenCalledTimes(1)
  })

  it('picks a legal cell', () => {
    const props = base()
    renderHook(() => useComputerTurn(props))
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS))
    expect(legalMoves(props.board, Player.light)).toContain(props.play.mock.calls[0][0])
  })

  it('stays out of it when the other colour is to move', () => {
    const props = base({ currentPlayer: Player.dark })
    renderHook(() => useComputerTurn(props))
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS * 3))
    expect(props.play).not.toHaveBeenCalled()
    expect(props.pass).not.toHaveBeenCalled()
  })

  it('stays out of a two-player game entirely', () => {
    const props = base({ computer: null })
    renderHook(() => useComputerTurn(props))
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS * 3))
    expect(props.play).not.toHaveBeenCalled()
  })

  it('does not move once the game is over', () => {
    const props = base({ finished: true })
    renderHook(() => useComputerTurn(props))
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS * 3))
    expect(props.play).not.toHaveBeenCalled()
  })

  it('passes instead of playing when it has no legal move', () => {
    // A board with only the computer's own discs: light flanks nothing, so it must pass.
    const size = BoardSize.small
    const board: Board = { cells: new Array(size * size).fill(Player.dark), size }
    // Leave one empty cell so the board is not "over" by fullness — light still has no flank.
    const cells = [...board.cells]
    cells[0] = null
    const props = base({ board: { cells, size } })
    renderHook(() => useComputerTurn(props))
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS))
    expect(props.play).not.toHaveBeenCalled()
    expect(props.pass).toHaveBeenCalledTimes(1)
  })

  it('reports thinking while it deliberates, then stops once it plays', () => {
    const props = base()
    const { result } = renderHook(() => useComputerTurn(props))
    expect(result.current.isThinking).toBe(true)
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS))
    expect(result.current.isThinking).toBe(false)
  })

  it('stops thinking when the turn passes back mid-think (an undo)', () => {
    // Undoing the human's move mid-deliberation hands the turn back before the computer replies. The
    // board must not stay locked with "thinking" on screen.
    const props = base()
    const { result, rerender } = renderHook((p: SpiedProps) => useComputerTurn(p), {
      initialProps: props,
    })
    expect(result.current.isThinking).toBe(true)
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS / 2))
    act(() => rerender({ ...props, currentPlayer: Player.dark }))
    expect(result.current.isThinking).toBe(false)
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS))
    expect(props.play).not.toHaveBeenCalled()
  })

  it('cancels the pending move on unmount', () => {
    const props = base()
    const { unmount } = renderHook(() => useComputerTurn(props))
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS / 2))
    unmount()
    act(() => vi.advanceTimersByTime(THINKING_TIME_MS * 2))
    expect(props.play).not.toHaveBeenCalled()
  })
})
