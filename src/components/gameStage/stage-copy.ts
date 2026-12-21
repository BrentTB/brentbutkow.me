/** The wording of the game bar and settings sheet, shared by every board game that uses them. */
export const stageCopy = {
  undo: 'Undo',
  redo: 'Redo',
  newGame: 'New game',
  playAgain: 'Play again',
  settings: 'Settings',
  settingsName: (summary: string) => `Settings, ${summary}`,
  sheetTitle: 'Game settings',
  done: 'Done',
  room: 'Room',
  roomLabel: (code: string | null) => (code === null ? 'Room' : `Room ${code}`),
  swapSeats: 'Swap seats',
  swapSeatsHint: 'Swap who goes first. Starts a new game.',
  youTag: 'You',
  computerTag: 'computer',

  /* The note under a seat's name. */
  toPlay: 'to play',
  thinking: 'thinking',
  wins: 'wins',
  draw: 'draw',
  waitingToJoin: 'waiting to join',
  leftRoom: 'left the room',
  wonOnTime: 'wins, the clock ran out',
  wonByDefault: 'wins, the other player left',

  /* The sheet's sections. */
  matchTitle: 'Match',
  playersTitle: 'Players',
  roomTitle: 'Room',
  displayTitle: 'Display',
  opponentLabel: 'Opponent',
  difficultyLabel: 'Difficulty',
}
