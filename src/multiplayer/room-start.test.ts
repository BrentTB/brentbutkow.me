import { describe, expect, it, vi } from 'vitest'
import { RoomStatus } from './multiplayer.types'
import { DEFAULT_ONLINE_COPY } from './online-copy'
import { OnlineRoom } from './useOnlineRoom'
import { roomStartAction, roomStartLabel } from './room-start'

const room = (overrides: Partial<OnlineRoom<number>>) =>
  ({
    status: RoomStatus.waiting,
    version: 0,
    canStart: true,
    start: vi.fn(),
    ...overrides,
  }) as OnlineRoom<number>

describe('room start', () => {
  it('starts the first game, then plays again', () => {
    expect(roomStartLabel(room({}), DEFAULT_ONLINE_COPY)).toBe(DEFAULT_ONLINE_COPY.startGame)
    expect(roomStartLabel(room({ version: 3 }), DEFAULT_ONLINE_COPY)).toBe(
      DEFAULT_ONLINE_COPY.playAgain
    )
    expect(roomStartLabel(room({ status: RoomStatus.finished }), DEFAULT_ONLINE_COPY)).toBe(
      DEFAULT_ONLINE_COPY.playAgain
    )
  })

  it('offers no action to a player who cannot start the room', () => {
    expect(roomStartAction(room({ canStart: false }), DEFAULT_ONLINE_COPY)).toBeUndefined()
  })

  it('starts the room when used', () => {
    const open = room({})
    roomStartAction(open, DEFAULT_ONLINE_COPY)?.onStart()
    expect(open.start).toHaveBeenCalledTimes(1)
  })
})
