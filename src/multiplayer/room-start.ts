import { RoomStatus } from './multiplayer.types'
import { OnlineCopy } from './online-copy'
import { OnlineRoom } from './useOnlineRoom'

/** The room's start button: "Start game" for the first game, "Play again" for every one after it. */
export function roomStartLabel(room: OnlineRoom<number>, copy: OnlineCopy): string {
  const played = room.status === RoomStatus.finished || room.version > 0
  return played ? copy.playAgain : copy.startGame
}

/** The start action for the game's bar, or undefined when this player cannot start the room's game. */
export function roomStartAction(
  room: OnlineRoom<number>,
  copy: OnlineCopy
): { label: string; onStart: () => void } | undefined {
  if (!room.canStart) return undefined
  return { label: roomStartLabel(room, copy), onStart: () => void room.start() }
}
