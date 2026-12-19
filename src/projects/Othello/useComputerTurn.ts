import { useEffect, useRef, useState } from 'react'
import { Board, Difficulty, Player } from './othello.types'
import { Rng } from '../../utils/rng'
import { chooseMove } from './engine/opponent'
import { SearchWorker, createSearchWorker } from './engine/search-worker-client'
import { prefersReducedMotion } from './components/Board/flip-timing'

/**
 * How long the computer appears to think, whatever the difficulty.
 *
 * Only the hard tier needs the time; the rest answer in under a millisecond. They wait anyway, so
 * every opponent feels like it is considering the board rather than slapping down a reply the instant
 * you lift your finger.
 */
export const THINKING_TIME_MS = 850

/** Headroom for the round trip to the search worker and back. */
const MESSAGE_HEADROOM_MS = 50

/** What the hard tier may spend searching: the thinking window, less the message headroom. */
const SEARCH_BUDGET_MS = THINKING_TIME_MS - MESSAGE_HEADROOM_MS

type ComputerTurnOptions = {
  board: Board
  /** Which colour the computer holds, or null in a two-player game. */
  computer: Player | null
  currentPlayer: Player
  difficulty: Difficulty
  /** True once the game is over. */
  finished: boolean
  rng: Rng
  /** How long the flip cascade of the move it is answering runs. It waits that out before replying. */
  flipCascadeMs: number
  play: (cell: number) => void
  /** Called when the computer has no legal move and must forfeit its turn. */
  pass: () => void
}

/**
 * Takes the computer's turn when it is its move: plays a cell, or passes when it has none.
 *
 * Keyed on the board itself rather than on a turn counter, so undo and redo cannot leave it convinced
 * it has already replied to a position it is now looking at again.
 *
 * The move is chosen first and the wait padded afterwards, so the total comes out the same for every
 * difficulty. Padding first and then searching would make the hard tier visibly slower than the rest.
 *
 * The hard tier searches in a worker: run on the main thread it holds the page for most of a second,
 * and the flip cascade of the move it is answering freezes until it is done.
 */
export function useComputerTurn({
  board,
  computer,
  currentPlayer,
  difficulty,
  finished,
  rng,
  flipCascadeMs,
  play,
  pass,
}: ComputerTurnOptions): { isThinking: boolean } {
  const [isThinking, setIsThinking] = useState(false)

  // Kept in refs so a change of identity mid-think does not restart the timer.
  const playRef = useRef(play)
  playRef.current = play
  const passRef = useRef(pass)
  passRef.current = pass
  const rngRef = useRef(rng)
  rngRef.current = rng
  const cascadeRef = useRef(flipCascadeMs)
  cascadeRef.current = flipCascadeMs

  // undefined until the hard tier first needs it; null where the environment has no workers.
  const workerRef = useRef<SearchWorker | null>()
  useEffect(
    () => () => {
      workerRef.current?.dispose()
      workerRef.current = undefined
    },
    []
  )

  const itsTurn = computer !== null && !finished && currentPlayer === computer

  useEffect(() => {
    if (!itsTurn || computer === null) {
      setIsThinking(false)
      return
    }

    setIsThinking(true)
    const startedAt = Date.now()
    // Replying while the last capture is still turning over cuts its flips short.
    const cascade = prefersReducedMotion() ? 0 : cascadeRef.current
    const replyAfter = Math.max(THINKING_TIME_MS, cascade)
    let settle: ReturnType<typeof setTimeout> | undefined
    let cancelled = false
    let inFlight = false

    const reply = (move: number | null) => {
      inFlight = false
      if (cancelled) return
      settle = setTimeout(
        () => {
          setIsThinking(false)
          if (move === null) passRef.current()
          else playRef.current(move)
        },
        Math.max(0, replyAfter - (Date.now() - startedAt))
      )
    }

    const searchHere = () =>
      chooseMove(board, computer, difficulty, { rng: rngRef.current, budgetMs: SEARCH_BUDGET_MS })

    if (difficulty === Difficulty.hard && workerRef.current === undefined) {
      workerRef.current = createSearchWorker()
    }
    const worker = difficulty === Difficulty.hard ? workerRef.current : null

    if (worker) {
      inFlight = true
      worker.find(board, computer, SEARCH_BUDGET_MS).then(reply, () => {
        if (!cancelled) reply(searchHere())
      })
    } else {
      reply(searchHere())
    }

    return () => {
      cancelled = true
      if (settle !== undefined) clearTimeout(settle)
      // A search still running would hold up the next one queued behind it, so drop that worker.
      if (inFlight && worker) {
        worker.dispose()
        workerRef.current = undefined
      }
      setIsThinking(false)
    }
  }, [board, computer, difficulty, itsTurn])

  return { isThinking }
}
