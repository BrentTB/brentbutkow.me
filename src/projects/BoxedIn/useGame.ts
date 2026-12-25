import { useCallback, useState } from 'react'
import { Placement } from './engine/board'
import { GameState, applyMove, createGame, isOver, settle, turnOf } from './engine/game'
import { Seating, isBot } from './seating'

type Snapshot = {
  game: GameState
  /** Which game this position belongs to. New game starts the next one. */
  gameNumber: number
}

type GameHistory = {
  snapshots: readonly Snapshot[]
  cursor: number
}

const fresh = (gameNumber: number): Snapshot => ({ game: createGame(), gameNumber })

/** Adds a position, dropping any that had been undone. */
const add = ({ snapshots, cursor }: GameHistory, next: Snapshot): GameHistory => ({
  snapshots: [...snapshots.slice(0, cursor + 1), next],
  cursor: cursor + 1,
})

/** The nearest position in a direction that a person can act on: their turn, or a finished game. */
function seek(
  { snapshots, cursor }: GameHistory,
  direction: 1 | -1,
  seating: Seating
): number | null {
  for (let at = cursor + direction; at >= 0 && at < snapshots.length; at += direction) {
    const { game } = snapshots[at]
    if (isOver(game) || !isBot(seating[turnOf(game)])) return at
  }
  return null
}

/**
 * The game on this device, with undo and redo. Both step from one person's turn to another's, taking
 * the bots' moves in between with them. New game is a step like any other, so it can be undone too.
 */
export function useGame(seating: Seating) {
  const [history, setHistory] = useState<GameHistory>(() => ({ snapshots: [fresh(0)], cursor: 0 }))
  const { game, gameNumber } = history.snapshots[history.cursor]

  /** Plays for whoever is on turn, then any passes that follow. An illegal placement does nothing. */
  const play = useCallback((placement: Placement) => {
    setHistory((past) => {
      const current = past.snapshots[past.cursor]
      const next = applyMove(current.game, placement)
      return next === null ? past : add(past, { ...current, game: settle(next) })
    })
  }, [])

  const newGame = useCallback(
    () => setHistory((past) => add(past, fresh(past.snapshots[past.cursor].gameNumber + 1))),
    []
  )

  /** Starts over and forgets the past, for when the people in the seats change. */
  const resetGame = useCallback(
    () =>
      setHistory((past) => ({
        snapshots: [fresh(past.snapshots[past.cursor].gameNumber + 1)],
        cursor: 0,
      })),
    []
  )

  const step = useCallback(
    (direction: 1 | -1) =>
      setHistory((past) => {
        const cursor = seek(past, direction, seating)
        return cursor === null ? past : { ...past, cursor }
      }),
    [seating]
  )

  return {
    game,
    gameNumber,
    play,
    newGame,
    resetGame,
    undo: useCallback(() => step(-1), [step]),
    redo: useCallback(() => step(1), [step]),
    canUndo: seek(history, -1, seating) !== null,
    canRedo: seek(history, 1, seating) !== null,
  }
}
