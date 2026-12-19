import { afterEach, describe, expect, it, vi } from 'vitest'
import { BoardSize, Player } from '../othello.types'
import { createBoard } from './board'
import { createSearchWorker } from './search-worker-client'
import { SearchRequest } from './search-protocol'

/** Stands in for the browser Worker: records posts and lets the test reply or crash. */
class FakeWorker {
  static last: FakeWorker
  posted: SearchRequest[] = []
  terminated = false
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null
  onerror: (() => void) | null = null
  onmessageerror: (() => void) | null = null
  constructor() {
    FakeWorker.last = this
  }
  postMessage(message: SearchRequest) {
    this.posted.push(message)
  }
  terminate() {
    this.terminated = true
  }
  reply(data: unknown) {
    this.onmessage?.(new MessageEvent('message', { data }))
  }
}

const board = createBoard(BoardSize.standard)

afterEach(() => vi.unstubAllGlobals())

describe('createSearchWorker', () => {
  it('is null where there are no workers', () => {
    vi.stubGlobal('Worker', undefined)
    expect(createSearchWorker()).toBeNull()
  })

  it('posts the request and resolves with the reply that matches its id', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const search = createSearchWorker()!
    const first = search.find(board, Player.dark, 100)
    const second = search.find(board, Player.light, 100)
    const [a, b] = FakeWorker.last.posted

    expect(a).toEqual({ id: a.id, board, player: Player.dark, budgetMs: 100 })
    FakeWorker.last.reply({ id: b.id, move: 20 })
    FakeWorker.last.reply({ id: a.id, move: null })
    await expect(first).resolves.toBeNull()
    await expect(second).resolves.toBe(20)
  })

  it('ignores a malformed reply', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const search = createSearchWorker()!
    const pending = search.find(board, Player.dark, 100)
    const { id } = FakeWorker.last.posted[0]
    FakeWorker.last.reply({ id, move: 'nineteen' })
    FakeWorker.last.reply({ id, move: 19 })
    await expect(pending).resolves.toBe(19)
  })

  it('rejects pending searches when the worker crashes', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const pending = createSearchWorker()!.find(board, Player.dark, 100)
    FakeWorker.last.onerror?.()
    await expect(pending).rejects.toThrow()
  })

  it('rejects pending searches and terminates the thread on dispose', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const search = createSearchWorker()!
    const pending = search.find(board, Player.dark, 100)
    search.dispose()
    await expect(pending).rejects.toThrow()
    expect(FakeWorker.last.terminated).toBe(true)
  })
})
