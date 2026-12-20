import { useCallback, useMemo, useState } from 'react'
import { Board, GameOutcome, Player } from './othello.types'
import { MoveFlips } from './components/Board/flip-timing'
import {
  applyMove,
  countPieces,
  createBoard,
  getCapturesAt,
  hasLegalMove,
  isGameOver,
  legalMoves,
  opponentOf,
} from './engine/board'

type GameSnapshot = {
  board: Board
  currentPlayer: Player
  /** The cell just played, or null for the opening position and for a pass. */
  lastMove: number | null
  /** The discs the move flipped, so the board can animate the turn. */
  flipped: number[]
  /** Who just passed to reach this position, for the status line. Null unless the last step was a pass. */
  skipped: Player | null
  /** The final tally once neither side can move, else null. */
  outcome: GameOutcome | null
  /** Rises with every position added, resets included, so the board can tell what is new. */
  seq: number
  /** Which game this position belongs to; New game and a reset start the next one. */
  game: number
}

/**
 * How far back you can step. A game runs to at most a board's worth of moves, so this only bites if
 * someone leans on New game, and dropping the oldest entries is a kinder failure than growing unbounded.
 */
export const MAX_HISTORY = 300

type GameHistory = {
  snapshots: GameSnapshot[]
  cursor: number
  /** The `seq` the next position added will take. */
  nextSeq: number
}

/**
 * Most moves the board animates at once: a move plus its reply, which an online poll can deliver
 * together, or a redo that steps over the computer's answer. A longer run (rejoining a room
 * mid-game) snaps into place.
 */
export const MAX_ANIMATED_MOVES = 2

const NO_MOVES: readonly MoveFlips[] = []

function outcomeOf(board: Board): GameOutcome | null {
  if (!isGameOver(board)) return null
  const counts = countPieces(board)
  const winner =
    counts.dark > counts.light ? Player.dark : counts.light > counts.dark ? Player.light : null
  return { dark: counts.dark, light: counts.light, winner }
}

const freshGame = (size: number, startsWith: Player, game: number): GameSnapshot => ({
  board: createBoard(size),
  currentPlayer: startsWith,
  lastMove: null,
  flipped: [],
  skipped: null,
  outcome: null,
  seq: 0,
  game,
})

const initialHistory =
  (size: number, startsWith: Player, game = 0, seq = 0) =>
  (): GameHistory => ({
    snapshots: [{ ...freshGame(size, startsWith, game), seq }],
    cursor: 0,
    nextSeq: seq + 1,
  })

/** Appends a position, dropping any branch that had been undone. */
function commit(history: GameHistory, next: Omit<GameSnapshot, 'seq'>): GameHistory {
  const kept = [
    ...history.snapshots.slice(0, history.cursor + 1),
    { ...next, seq: history.nextSeq },
  ]
  const snapshots = kept.slice(Math.max(0, kept.length - MAX_HISTORY))
  return { snapshots, cursor: snapshots.length - 1, nextSeq: history.nextSeq + 1 }
}

/**
 * The moves that lead from the position on screen (`shownSeq`) to the one at the cursor, oldest first:
 * empty after undo, after a reset, or when more than `MAX_ANIMATED_MOVES` arrive at once.
 */
function movesSince(history: GameHistory, shownSeq: number): readonly MoveFlips[] {
  const moves: MoveFlips[] = []
  for (let at = history.cursor; at >= 0; at--) {
    const snapshot = history.snapshots[at]
    if (snapshot.seq === shownSeq) return moves
    if (snapshot.seq < shownSeq || moves.length === MAX_ANIMATED_MOVES) return NO_MOVES
    moves.unshift({ move: snapshot.lastMove, flipped: snapshot.flipped })
  }
  return NO_MOVES
}

/**
 * The side whose pass the viewer has not answered yet: one owed right now, or one committed since the
 * viewer last put a disc down. `viewer` null means both colours play on this screen. Stops at the
 * start of a game, so a pass never carries over into the next one.
 */
function unansweredPass(
  history: GameHistory,
  passOwed: boolean,
  viewer: Player | null
): Player | null {
  const here = history.snapshots[history.cursor]
  if (here.outcome !== null) return null
  if (passOwed) return here.currentPlayer
  for (let at = history.cursor; at >= 0; at--) {
    const snapshot = history.snapshots[at]
    if (snapshot.skipped !== null) return snapshot.skipped
    if (snapshot.lastMove === null) return null
    // After a move the turn has gone across, so the mover is the other colour.
    const mover = opponentOf(snapshot.currentPlayer)
    if (viewer === null || mover === viewer) return null
  }
  return null
}

/**
 * The game itself: whose turn it is, what is on the board, the running score, and whether it is over.
 * All the rules live in `engine/`, so this only sequences them.
 *
 * State is a list of positions with a cursor rather than a single board, which is what makes undo and
 * redo possible. Starting a new game appends a position like any other, so it can be undone too.
 *
 * A pass is a position in its own right, not a silent skip: online it maps to a move on the wire, so
 * both clients agree on whose turn it is, and locally it gives the status line a moment to say who had
 * no move. `mustPass` says the side to move has none; the caller decides when to commit the pass — a
 * local game passes at once, an online one sends it and waits for the echo.
 *
 * `computer` is the seat the computer holds, so history can skip the positions it would answer.
 * `startsWith` is who opens; an online room may hand the first move to either colour.
 */
export function useGame(
  size: number,
  computer: Player | null = null,
  startsWith: Player = Player.dark
) {
  const [history, setHistory] = useState<GameHistory>(initialHistory(size, startsWith))

  const current = history.snapshots[history.cursor]

  // The moves to animate, worked out once per new position and then held, so a re-render for some
  // other reason does not drop them while discs are still turning.
  const [shown, setShown] = useState({ seq: current.seq, moves: NO_MOVES })
  if (shown.seq !== current.seq) {
    setShown({ seq: current.seq, moves: movesSince(history, shown.seq) })
  }

  const canRestOn = useCallback(
    (game: GameSnapshot) =>
      computer === null || game.outcome !== null || game.currentPlayer !== computer,
    [computer]
  )

  const seek = useCallback(
    (snapshots: GameSnapshot[], from: number, direction: 1 | -1): number | null => {
      for (let at = from + direction; at >= 0 && at < snapshots.length; at += direction) {
        if (canRestOn(snapshots[at])) return at
      }
      return null
    },
    [canRestOn]
  )

  const playAt = useCallback((index: number) => {
    setHistory((past) => {
      const game = past.snapshots[past.cursor]
      if (game.outcome || getCapturesAt(game.board, index, game.currentPlayer).length === 0) {
        return past
      }
      const { board, flipped } = applyMove(game.board, index, game.currentPlayer)
      return commit(past, {
        board,
        currentPlayer: opponentOf(game.currentPlayer),
        lastMove: index,
        flipped,
        skipped: null,
        outcome: outcomeOf(board),
        game: game.game,
      })
    })
  }, [])

  /** Forfeits the turn. Legal only when the side to move genuinely has none — a guard for online input. */
  const pass = useCallback(() => {
    setHistory((past) => {
      const game = past.snapshots[past.cursor]
      if (game.outcome || hasLegalMove(game.board, game.currentPlayer)) return past
      return commit(past, {
        board: game.board,
        currentPlayer: opponentOf(game.currentPlayer),
        lastMove: null,
        flipped: [],
        skipped: game.currentPlayer,
        outcome: outcomeOf(game.board),
        game: game.game,
      })
    })
  }, [])

  const newGame = useCallback(
    (opensWith: Player = startsWith, nextSize: number = size) =>
      setHistory((past) =>
        commit(past, freshGame(nextSize, opensWith, past.snapshots[past.cursor].game + 1))
      ),
    [size, startsWith]
  )

  /**
   * Starts fresh and drops the past entirely, unlike `newGame` which appends an undoable position. Used
   * when the board size changes: the previous game was played on a different board, so there is nothing
   * coherent to undo back into.
   */
  const resetGame = useCallback(
    (opensWith: Player = startsWith, nextSize: number = size) =>
      setHistory((past) =>
        initialHistory(nextSize, opensWith, past.snapshots[past.cursor].game + 1, past.nextSeq)()
      ),
    [size, startsWith]
  )

  const undo = useCallback(
    () =>
      setHistory((past) => {
        const target = seek(past.snapshots, past.cursor, -1)
        return target === null ? past : { ...past, cursor: target }
      }),
    [seek]
  )

  const redo = useCallback(
    () =>
      setHistory((past) => {
        const target = seek(past.snapshots, past.cursor, 1)
        return target === null ? past : { ...past, cursor: target }
      }),
    [seek]
  )

  const legalCells = useMemo(
    () => (current.outcome ? [] : legalMoves(current.board, current.currentPlayer)),
    [current]
  )

  const counts = useMemo(() => countPieces(current.board), [current])

  const mustPass = current.outcome === null && legalCells.length === 0

  const recentPass = useCallback(
    (viewer: Player | null) => unansweredPass(history, mustPass, viewer),
    [history, mustPass]
  )

  return {
    board: current.board,
    currentPlayer: current.currentPlayer,
    lastMove: current.lastMove,
    /** The moves whose captures the board should turn over, oldest first; empty when it should snap. */
    animated: shown.seq === current.seq ? shown.moves : NO_MOVES,
    /** Changes with every new position, for anything timed off the latest change to the board. */
    positionKey: current.seq,
    /** Which game is on the board, so a new one can start from fresh discs. */
    gameNumber: current.game,
    skipped: current.skipped,
    outcome: current.outcome,
    counts,
    legalCells,
    /** The side to move has no legal move but the game is not over: a pass is owed. */
    mustPass,
    /**
     * Who passed, for as long as the viewer has not moved since: the pass stays news until then. Pass
     * the colour played on this screen, or null when both are.
     */
    recentPass,
    playAt,
    pass,
    newGame,
    resetGame,
    undo,
    redo,
    canUndo: seek(history.snapshots, history.cursor, -1) !== null,
    canRedo: seek(history.snapshots, history.cursor, 1) !== null,
  }
}
