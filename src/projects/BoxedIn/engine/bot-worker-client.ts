import { BotRequest, isBotResponse } from './bot-protocol'

/** Bots thinking on their own thread. */
export type BotWorker = {
  /** Resolves with the chosen move as a wire value; rejects if the worker fails or is stopped. */
  choose: (request: Omit<BotRequest, 'id'>) => Promise<number>
  dispose: () => void
}

type Pending = {
  resolve: (move: number) => void
  reject: (reason: Error) => void
}

/** A worker for the bots, or null where the environment has none (tests, old browsers). */
export function createBotWorker(): BotWorker | null {
  if (typeof Worker === 'undefined') return null

  const worker = new Worker(new URL('./bot.worker.ts', import.meta.url), { type: 'module' })
  const pending = new Map<number, Pending>()
  let nextId = 1

  const failAll = (reason: string) => {
    pending.forEach((entry) => entry.reject(new Error(reason)))
    pending.clear()
  }

  worker.onmessage = (event: MessageEvent<unknown>) => {
    if (!isBotResponse(event.data)) return
    const entry = pending.get(event.data.id)
    if (!entry) return
    pending.delete(event.data.id)
    entry.resolve(event.data.move)
  }
  worker.onerror = () => failAll('The Boxed In bot worker stopped unexpectedly')
  worker.onmessageerror = () => failAll('The Boxed In bot worker sent a bad message')

  return {
    choose: (request) =>
      new Promise((resolve, reject) => {
        const id = nextId++
        pending.set(id, { resolve, reject })
        worker.postMessage({ id, ...request })
      }),
    dispose: () => {
      failAll('The Boxed In bot worker was stopped')
      worker.terminate()
    },
  }
}
