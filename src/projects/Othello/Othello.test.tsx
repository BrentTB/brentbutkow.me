import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { Outcome, RoomStatus, Seat, SeatInfo } from '../../multiplayer/multiplayer.types'
import { Connection, OnlineRoom, UseOnlineRoomOptions } from '../../multiplayer/useOnlineRoom'
import { saveRoomSession } from '../../multiplayer/room-session'
import { Othello } from './Othello'
import {
  BOARD_SIZE_LABELS,
  DEFAULT_PLAYERS,
  DIFFICULTY_BLURBS,
  MODE_LABELS,
  YOU_PLAY_LABELS,
  gameCopy,
} from './data'
import { stageCopy } from '../../components/gameStage/stage-copy'
import { OTHELLO_GAME_ID } from './online'
import { BoardSize, Difficulty, FlipSpeed, GameMode, Player, Starter } from './othello.types'
import { FLIP_TIMING } from './components/Board/flip-timing'

/** Longer than any one capture's cascade at either speed on an 8×8 board. */
const flipCascadeMsCap =
  8 * FLIP_TIMING[FlipSpeed.slow].stepMs + FLIP_TIMING[FlipSpeed.slow].durationMs

let baseRoom: OnlineRoom<number>
let roomOverrides: Partial<OnlineRoom<number>> = {}
let roomProps: UseOnlineRoomOptions<number> | null = null

vi.mock('../../multiplayer/useOnlineRoom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../multiplayer/useOnlineRoom')>()
  return {
    ...actual,
    useOnlineRoom: (options: UseOnlineRoomOptions<number>) => {
      roomProps = options
      return { ...baseRoom, ...roomOverrides }
    },
  }
})

const PINNED_SEED = 20260806

const seat = (which: Seat, name: string, joined = true): SeatInfo => ({
  seat: which,
  name,
  colour: '0',
  joined,
})

function idleRoom(): OnlineRoom<number> {
  return {
    connection: Connection.idle,
    status: null,
    code: null,
    cellCount: 64,
    mySeat: null,
    seats: [],
    version: 0,
    isMyTurn: false,
    opponentPresent: false,
    opponentLeft: false,
    firstSeat: Seat.first,
    outcome: null,
    winnerSeat: null,
    turnEndsAt: null,
    moveLimitSeconds: null,
    error: null,
    create: vi.fn(async () => undefined),
    join: vi.fn(async () => undefined),
    findGame: vi.fn(async () => undefined),
    submit: vi.fn(async () => true),
    aim: vi.fn(async () => undefined),
    publishProfile: vi.fn(async () => undefined),
    start: vi.fn(async () => undefined),
    canStart: false,
    changeSettings: vi.fn(async () => undefined),
    canChangeSettings: false,
    isOpen: false,
    leave: vi.fn(),
  }
}

const activeRoom = (overrides: Partial<OnlineRoom<number>> = {}): Partial<OnlineRoom<number>> => ({
  connection: Connection.connected,
  status: RoomStatus.active,
  code: 'AB2K9M',
  mySeat: Seat.first,
  seats: [seat(Seat.first, 'Ada'), seat(Seat.second, 'Linus')],
  opponentPresent: true,
  isMyTurn: true,
  ...overrides,
})

const holdASeat = () =>
  saveRoomSession(OTHELLO_GAME_ID, { code: 'AB2K9M', token: 'token', seat: Seat.first })

beforeEach(() => {
  baseRoom = idleRoom()
  roomOverrides = {}
  roomProps = null
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.sessionStorage.clear()
  window.localStorage.clear()
})

const renderGame = () => {
  const view = render(
    <MemoryRouter>
      <FunModeProvider>
        <Othello computerSeed={PINNED_SEED} />
      </FunModeProvider>
    </MemoryRouter>
  )
  const roomChanged = (next: Partial<OnlineRoom<number>>) => {
    roomOverrides = { ...roomOverrides, ...next }
    act(() => {
      view.rerender(
        <MemoryRouter>
          <FunModeProvider>
            <Othello computerSeed={PINNED_SEED} />
          </FunModeProvider>
        </MemoryRouter>
      )
    })
  }
  return { ...view, roomChanged }
}

/** Opens the settings sheet, where the board size, opponent and names live. */
const openSettings = () => fireEvent.click(screen.getByRole('button', { name: /^Settings/ }))

const isDisabled = (element: HTMLElement) => element.hasAttribute('disabled')
// A taken cell ends "…, Dark"; a legal one ends "…legal move for Dark", so the comma keeps them apart.
const takenDiscs = () => screen.getAllByRole('button', { name: /, (Dark|Light|Computer)$/ })

describe('Othello — local play', () => {
  it('opens with the four centre discs and dark to move', () => {
    renderGame()
    expect(screen.getByText(gameCopy.turn('Dark'))).toBeTruthy()
    expect(takenDiscs()).toHaveLength(4)
  })

  it('plays a legal move, flips a disc, and passes the turn to light', () => {
    renderGame()
    fireEvent.click(screen.getByRole('button', { name: gameCopy.cellLegalLabel(3, 4, 'Dark') }))
    // Dark placed one and flipped one: four discs become five, and it is now light's move.
    expect(takenDiscs()).toHaveLength(5)
    expect(screen.getByText(gameCopy.turn('Light'))).toBeTruthy()
  })

  it('resizes the board to a new game when the size changes', () => {
    renderGame()
    openSettings()
    fireEvent.click(screen.getByRole('radio', { name: BOARD_SIZE_LABELS[BoardSize.small] }))
    // 6×6 = 36 cells, back to the four opening discs.
    expect(screen.getAllByRole('button', { name: /^Row \d/ }).length).toBe(BoardSize.small ** 2)
    expect(takenDiscs()).toHaveLength(4)
  })

  it('offers New game in a local game', () => {
    renderGame()
    expect(screen.getByRole('button', { name: stageCopy.newGame })).toBeTruthy()
  })

  it('lights the winner’s seat and offers Play again once the board is played out', () => {
    vi.useFakeTimers()
    try {
      renderGame()
      // A quick 6×6 hotseat game, playing the first legal move each turn until it is over.
      openSettings()
      act(() => {
        fireEvent.click(screen.getByRole('radio', { name: BOARD_SIZE_LABELS[BoardSize.small] }))
      })

      // The screen-reader line: "Dark wins", or the tie. The seat's own note is just "wins".
      const result = () => screen.queryByText(/ wins$|level pegging/i)
      for (let step = 0; step < 120 && result() === null; step++) {
        const legal = screen
          .queryAllByRole('button', { name: /legal move for/ })
          .filter((cell) => cell.getAttribute('aria-disabled') !== 'true')
        act(() => {
          if (legal.length > 0) fireEvent.click(legal[0])
          // Discs still turning, or a side with no move auto-passing after a short notice: let it run.
          else vi.advanceTimersByTime(1000)
        })
      }

      const line = result()
      expect(line).not.toBeNull()
      act(() => vi.advanceTimersByTime(flipCascadeMsCap))
      // A win lights one seat in the accent; a tie marks both seats as a draw.
      const tie = /level pegging/i.test(line?.textContent ?? '')
      if (tie) expect(screen.getAllByText(stageCopy.draw)).toHaveLength(2)
      else expect(screen.getByText(stageCopy.wins).closest('[data-won]')).not.toBeNull()
      expect(document.querySelector('[data-active]')).toBeNull()

      const again = screen.getByRole('button', { name: stageCopy.playAgain })
      expect(again.getAttribute('data-primary')).toBe('true')
      act(() => fireEvent.click(again))
      expect(takenDiscs()).toHaveLength(4)
      expect(screen.getByRole('button', { name: stageCopy.newGame })).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('marks the opponent and board once a game is under way, and a new opponent starts afresh', () => {
    renderGame()
    openSettings()
    expect(screen.queryByText(gameCopy.restartNote)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: stageCopy.done }))

    fireEvent.click(screen.getByRole('button', { name: gameCopy.cellLegalLabel(3, 4, 'Dark') }))
    expect(takenDiscs()).toHaveLength(5)
    openSettings()
    expect(screen.getByText(gameCopy.restartNote)).toBeTruthy()
    // The footnote's star, and one each on Opponent and Board.
    expect(screen.getAllByText('*', { exact: false })).toHaveLength(3)

    fireEvent.click(screen.getByRole('radio', { name: MODE_LABELS[GameMode.onePlayer] }))
    expect(takenDiscs()).toHaveLength(4)
  })

  it('asks about difficulty and your colour only against the computer', () => {
    renderGame()
    openSettings()
    expect(screen.queryByRole('radiogroup', { name: stageCopy.difficultyLabel })).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: MODE_LABELS[GameMode.onePlayer] }))
    expect(screen.getByRole('radiogroup', { name: stageCopy.difficultyLabel })).toBeTruthy()
    expect(screen.getByText(DIFFICULTY_BLURBS[Difficulty.intermediate])).toBeTruthy()
    expect(screen.getByRole('radio', { name: YOU_PLAY_LABELS[Starter.you] })).toBeTruthy()
  })

  it('marks the computer’s player in the sheet, and only against the computer', () => {
    renderGame()
    openSettings()
    expect(screen.queryByText(stageCopy.computerTag)).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: MODE_LABELS[GameMode.onePlayer] }))
    const row = (name: string) => screen.getByLabelText(gameCopy.nameLabel(name)).closest('label')
    expect(row('Light')?.textContent).toContain(stageCopy.computerTag)
    expect(row('Dark')?.textContent).not.toContain(stageCopy.computerTag)
  })

  it('renames a player from the sheet, and the seat follows', () => {
    renderGame()
    openSettings()
    fireEvent.change(screen.getByLabelText(gameCopy.nameLabel('Dark')), {
      target: { value: 'Ada' },
    })
    expect(screen.getByText(gameCopy.turn('Ada'))).toBeTruthy()
  })

  /**
   * The board took the next move the moment a disc landed, so a quick tap could capture a disc still
   * turning from the last capture and make it jump.
   */
  it('takes no move while the last capture is still turning over', () => {
    vi.useFakeTimers()
    renderGame()
    fireEvent.click(screen.getByRole('button', { name: gameCopy.cellLegalLabel(3, 4, 'Dark') }))
    const legal = () => screen.getAllByRole('button').filter((b) => b.hasAttribute('data-legal'))
    const playable = () => legal().filter((b) => b.getAttribute('aria-disabled') !== 'true')

    // Light's rings are up at once, greyed out until the capture has finished turning.
    expect(screen.getByText(gameCopy.turn('Light'))).toBeTruthy()
    expect(legal().length).toBeGreaterThan(0)
    expect(playable()).toHaveLength(0)

    act(() => vi.advanceTimersByTime(flipCascadeMsCap))
    expect(playable()).toHaveLength(legal().length)
  })
})

describe('Othello — swapping seats', () => {
  const seats = () => [...document.querySelectorAll('[data-side]')] as HTMLElement[]

  it('moves your name to the other colour, so you go second, on a fresh board', () => {
    renderGame()
    openSettings()
    fireEvent.change(screen.getByLabelText(gameCopy.nameLabel('Dark')), {
      target: { value: 'Ada' },
    })
    fireEvent.click(screen.getByRole('button', { name: gameCopy.cellLegalLabel(3, 4, 'Ada') }))

    fireEvent.click(screen.getByRole('button', { name: stageCopy.swapSeats }))

    const [dark, light] = seats()
    expect(dark.textContent).toContain(DEFAULT_PLAYERS[Player.dark].name)
    expect(light.textContent).toContain('Ada')
    expect(screen.getByText(gameCopy.turn(DEFAULT_PLAYERS[Player.dark].name))).toBeTruthy()
  })

  it('hands the computer the opening move and dark', () => {
    renderGame()
    openSettings()
    fireEvent.click(screen.getByRole('radio', { name: MODE_LABELS[GameMode.onePlayer] }))

    fireEvent.click(screen.getByRole('button', { name: stageCopy.swapSeats }))

    expect(seats()[0].textContent).toContain(gameCopy.computerName)
    expect(seats()[1].textContent).toContain(DEFAULT_PLAYERS[Player.light].name)
    expect(
      screen
        .getByRole('radio', { name: YOU_PLAY_LABELS[Starter.computer] })
        .getAttribute('aria-checked')
    ).toBe('true')
  })
})

describe('Othello — online play', () => {
  it('locks the board when it is not your turn', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    roomChanged(activeRoom({ isMyTurn: false }))
    // Legal cells keep their greyed rings and stay focusable, but are inert; the rest are disabled.
    for (const cell of screen.getAllByRole('button', { name: /^Row \d/ })) {
      expect(isDisabled(cell) || cell.getAttribute('aria-disabled') === 'true').toBe(true)
    }
  })

  it('sends a tapped cell to the room on your turn', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    roomChanged(activeRoom({ isMyTurn: true }))
    fireEvent.click(screen.getByRole('button', { name: gameCopy.cellLegalLabel(3, 4, 'Ada') }))
    expect(baseRoom.submit).toHaveBeenCalledWith(2 * 8 + 3) // idx(2,3) on the 8×8 board = 19
  })

  it('aims the first tap in confirm mode, so a timeout plays it rather than forfeiting', () => {
    localStorage.setItem('othello-move-commit', 'confirm')
    holdASeat()
    const { roomChanged } = renderGame()
    roomChanged(activeRoom({ isMyTurn: true }))
    fireEvent.click(screen.getByRole('button', { name: gameCopy.cellLegalLabel(3, 4, 'Ada') }))
    // First tap aims (tells the server) rather than committing the move.
    expect(baseRoom.aim).toHaveBeenCalledWith(2 * 8 + 3)
    expect(baseRoom.submit).not.toHaveBeenCalled()
  })

  it('wires the room to Othello’s id and board size', () => {
    holdASeat()
    renderGame()
    expect(roomProps?.gameId).toBe(OTHELLO_GAME_ID)
    expect(roomProps?.cellCount).toBe(64)
  })

  it('shows two unnamed players as their disc colours, not both the same', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    // Both seats joined but neither has typed a name — the reported "both called Dark" case.
    roomChanged(
      activeRoom({ seats: [seat(Seat.first, ''), seat(Seat.second, '')], isMyTurn: true })
    )
    // The opener is dark, the other light: the opening discs read as one of each.
    expect(screen.getAllByRole('button', { name: /, Dark$/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /, Light$/ }).length).toBeGreaterThan(0)
  })

  it('does not claim a turn before the game has started', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    // Both players are in the room, but nobody has pressed start yet.
    roomChanged(activeRoom({ status: RoomStatus.waiting, isMyTurn: false }))
    expect(document.querySelector('[data-active]')).toBeNull()
    expect(screen.queryByText(stageCopy.toPlay)).toBeNull()
  })

  it('shows the room on the bar and the move clock on the seats', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    roomChanged(activeRoom({ moveLimitSeconds: 60, turnEndsAt: null }))
    expect(screen.getByRole('button', { name: stageCopy.roomLabel('AB2K9M') })).toBeTruthy()
    expect(screen.getByText(stageCopy.youTag)).toBeTruthy()
    // No deadline yet: both seats show the full minute.
    expect(screen.getAllByText('1:00')).toHaveLength(2)
  })

  it('says on the empty seat that the room is waiting for someone', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    roomChanged(
      activeRoom({
        status: RoomStatus.waiting,
        opponentPresent: false,
        seats: [seat(Seat.first, 'Ada')],
      })
    )
    expect(screen.getByText(stageCopy.waitingToJoin)).toBeTruthy()
  })

  it('gives the host a start button on the bar', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    roomChanged(activeRoom({ status: RoomStatus.waiting, canStart: true }))
    fireEvent.click(screen.getByRole('button', { name: gameCopy.online.startGame }))
    expect(baseRoom.start).toHaveBeenCalledTimes(1)
  })

  it('hides the local undo/redo/New game controls in a room', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    // A joiner (not the owner) especially should not see a local New game button — resetting the
    // board is the owner's call, through the room panel's Start / Play again.
    roomChanged(activeRoom({ mySeat: Seat.second }))
    expect(screen.queryByRole('button', { name: stageCopy.newGame })).toBeNull()
    expect(screen.queryByRole('button', { name: stageCopy.undo })).toBeNull()
    expect(screen.queryByRole('button', { name: stageCopy.redo })).toBeNull()
  })

  it('lights up the winner’s discs when the clock decides the game', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    // Dark (the opener) wins on time: there is no board-full outcome, so the glow comes off the room.
    roomChanged(
      activeRoom({
        status: RoomStatus.finished,
        outcome: Outcome.timeout,
        winnerSeat: Seat.first,
        seats: [seat(Seat.first, ''), seat(Seat.second, '')],
      })
    )
    const won = screen.getAllByRole('button').filter((b) => b.hasAttribute('data-won'))
    expect(won.length).toBeGreaterThan(0)
    for (const disc of won) expect(disc.getAttribute('aria-label')).toMatch(/, Dark$/)
  })

  it('adopts the room’s board size when matched into a different one', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    // Matched into a 10×10 room though this client defaulted to 8×8.
    roomChanged(activeRoom({ cellCount: 100 }))
    openSettings()
    const largePill = screen.getByRole('radio', { name: BOARD_SIZE_LABELS[BoardSize.large] })
    expect(largePill.getAttribute('aria-checked')).toBe('true')
  })

  it('defaults your name to your disc colour, and lets you change it', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    // A fresh room where neither seat has a name yet: your field starts as your colour, not empty.
    roomChanged(activeRoom({ seats: [seat(Seat.first, ''), seat(Seat.second, '')] }))
    const field = screen.getByLabelText(gameCopy.online.yourNameLabel) as HTMLInputElement
    expect(field.value).toBe('Dark') // seat 0 opens, so it plays dark

    fireEvent.change(field, { target: { value: 'Zed' } })
    expect(field.value).toBe('Zed')
  })

  it('restores a name you had typed when you reload into the seat', () => {
    holdASeat()
    const { roomChanged } = renderGame()
    // The server still has the name this seat published before the reload.
    roomChanged(activeRoom({ seats: [seat(Seat.first, 'Ada'), seat(Seat.second, '')] }))
    const field = screen.getByLabelText(gameCopy.online.yourNameLabel) as HTMLInputElement
    expect(field.value).toBe('Ada')
  })

  /** Confirming cleared the aimed disc before the server answered, leaving the cell empty meanwhile. */
  it('keeps the aimed disc up while the confirmed move is on its way', () => {
    localStorage.setItem('othello-move-commit', 'confirm')
    holdASeat()
    baseRoom.submit = vi.fn(() => new Promise<boolean>(() => {}))
    const { roomChanged } = renderGame()
    roomChanged(activeRoom({ isMyTurn: true }))
    const cell = () => screen.getAllByRole('button', { name: /^Row \d/ })[2 * 8 + 3]
    fireEvent.click(cell())
    fireEvent.click(cell())
    expect(baseRoom.submit).toHaveBeenCalledWith(2 * 8 + 3)
    expect(cell().querySelector('[data-ghost]')).not.toBeNull()
  })

  /** The winner's glow came on in the same frame as the last capture, ahead of its flips. */
  it('lights the winner only once the last capture has turned over', () => {
    vi.useFakeTimers()
    holdASeat()
    const { roomChanged } = renderGame()
    roomChanged(
      activeRoom({
        status: RoomStatus.finished,
        outcome: Outcome.timeout,
        winnerSeat: Seat.first,
        seats: [seat(Seat.first, ''), seat(Seat.second, '')],
      })
    )
    act(() => roomProps?.onRemoteMove(2 * 8 + 3, 0))
    const won = () => screen.getAllByRole('button').filter((b) => b.hasAttribute('data-won'))
    expect(won()).toHaveLength(0)
    act(() => vi.advanceTimersByTime(flipCascadeMsCap))
    expect(won().length).toBeGreaterThan(0)
  })
})
