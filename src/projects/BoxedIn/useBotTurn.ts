import { useEffect, useRef } from 'react'
import { Placement } from './engine/board'
import { answerBot } from './engine/bot-protocol'
import { BotWorker, createBotWorker } from './engine/bot-worker-client'
import { Difficulty, Personality } from './engine/bots'
import { GameState, turnOf } from './engine/game'
import { fromWire } from './engine/wire'

/** The least time a bot takes over a move, so three in a row can be followed. */
export const BOT_PAUSE_MS = 650

type BotTurnOptions = {
  game: GameState
  /** The bot on turn, or null when it is a person's turn or the game is over. */
  personality: Personality | null
  difficulty: Difficulty
  /** Seeds this one choice. The same position and seed give the same move. */
  seed: number
  play: (placement: Placement) => void
}

/**
 * Takes the turn when it belongs to a bot. The bots think in a worker, because the hard tier would hold
 * up the page on a phone; without one, or if it fails, they think here instead.
 */
export function useBotTurn({ game, personality, difficulty, seed, play }: BotTurnOptions): void {
  const playRef = useRef(play)
  playRef.current = play

  // undefined until a bot first needs it; null where there are no workers, or once one has failed.
  const workerRef = useRef<BotWorker | null>()
  useEffect(
    () => () => {
      workerRef.current?.dispose()
      workerRef.current = undefined
    },
    []
  )

  useEffect(() => {
    if (personality === null) return
    let cancelled = false
    let settle: ReturnType<typeof setTimeout> | undefined
    const startedAt = Date.now()

    const { table, cells, hands } = game
    const request = {
      position: { table, cells, hands },
      seat: turnOf(game),
      style: { personality, difficulty },
      seed,
    }
    const reply = (move: number) => {
      if (cancelled) return
      const placement = fromWire(table, move)
      if (placement === null) return
      settle = setTimeout(
        () => playRef.current(placement),
        Math.max(0, BOT_PAUSE_MS - (Date.now() - startedAt))
      )
    }
    const thinkHere = () => {
      if (!cancelled) reply(answerBot({ id: 0, ...request }).move)
    }

    if (workerRef.current === undefined) workerRef.current = createBotWorker()
    const worker = workerRef.current
    if (worker === null) thinkHere()
    else {
      worker.choose(request).then(reply, () => {
        // A worker that failed to load says so once and then never answers, so it gets no second turn.
        if (workerRef.current === worker) {
          worker.dispose()
          workerRef.current = null
        }
        thinkHere()
      })
    }

    return () => {
      cancelled = true
      if (settle !== undefined) clearTimeout(settle)
    }
  }, [game, personality, difficulty, seed])
}
