import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBotWorker } from './bot-worker-client'
import { BotRequest } from './bot-protocol'
import { Difficulty, Personality } from './bots'
import { createGame } from './game'

/** Stands in for the browser Worker: records posts and lets the test reply or crash. */
class FakeWorker {
  static last: FakeWorker
  posted: BotRequest[] = []
  terminated = false
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null
  onerror: (() => void) | null = null
  constructor() {
    FakeWorker.last = this
  }
  postMessage(message: BotRequest) {
    this.posted.push(message)
  }
  terminate() {
    this.terminated = true
  }
  reply(data: unknown) {
    this.onmessage?.(new MessageEvent('message', { data }))
  }
}

const request = {
  position: createGame(),
  seat: 0,
  style: { personality: Personality.blocker, difficulty: Difficulty.hard },
  seed: 1,
}

function start() {
  vi.stubGlobal('Worker', FakeWorker)
  const worker = createBotWorker()
  if (worker === null) throw new Error('no worker')
  return worker
}

afterEach(() => vi.unstubAllGlobals())

describe('createBotWorker', () => {
  it('is null where there are no workers', () => {
    vi.stubGlobal('Worker', undefined)
    expect(createBotWorker()).toBeNull()
  })

  it('matches replies to requests by id and ignores malformed ones', async () => {
    const worker = start()
    const first = worker.choose(request)
    const second = worker.choose({ ...request, seat: 1 })
    const [a, b] = FakeWorker.last.posted
    FakeWorker.last.reply({ id: b.id, move: 20 })
    FakeWorker.last.reply({ id: a.id, move: 'nineteen' })
    FakeWorker.last.reply({ id: a.id, move: 19 })
    await expect(first).resolves.toBe(19)
    await expect(second).resolves.toBe(20)
  })

  it('rejects what is waiting when it crashes or is stopped', async () => {
    const worker = start()
    const crashed = worker.choose(request)
    FakeWorker.last.onerror?.()
    await expect(crashed).rejects.toThrow()
    const stopped = worker.choose(request)
    worker.dispose()
    await expect(stopped).rejects.toThrow()
    expect(FakeWorker.last.terminated).toBe(true)
  })
})
