import { Board, Player } from '../othello.types'
import { isSearchResponse } from './search-protocol'

/** A search running on its own thread, so the page keeps animating while the hard tier thinks. */
export type SearchWorker = {
  /** Resolves with the chosen cell (null to pass); rejects if the worker fails. */
  find: (board: Board, player: Player, budgetMs: number) => Promise<number | null>
  dispose: () => void
}

type Pending = {
  resolve: (move: number | null) => void
  reject: (reason: Error) => void
}

/** A worker-backed search, or null where the environment has no workers (tests, old browsers). */
export function createSearchWorker(): SearchWorker | null {
  if (typeof Worker === 'undefined') return null

  const worker = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' })
  const pending = new Map<number, Pending>()
  let nextId = 1

  const failAll = (reason: Error) => {
    pending.forEach((entry) => entry.reject(reason))
    pending.clear()
  }

  worker.onmessage = (event: MessageEvent<unknown>) => {
    if (!isSearchResponse(event.data)) return
    const entry = pending.get(event.data.id)
    if (!entry) return
    pending.delete(event.data.id)
    entry.resolve(event.data.move)
  }
  worker.onerror = () => failAll(new Error('The Othello search worker stopped unexpectedly'))
  worker.onmessageerror = () => failAll(new Error('The Othello search worker sent a bad message'))

  return {
    find: (board, player, budgetMs) =>
      new Promise((resolve, reject) => {
        const id = nextId++
        pending.set(id, { resolve, reject })
        worker.postMessage({ id, board, player, budgetMs })
      }),
    dispose: () => {
      failAll(new Error('The Othello search worker was stopped'))
      worker.terminate()
    },
  }
}
