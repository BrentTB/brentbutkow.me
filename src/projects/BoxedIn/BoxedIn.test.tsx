import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stageCopy } from '../../components/gameStage/stage-copy'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { BoxedIn } from './BoxedIn'
import { BOT_BLURBS, PIECE_NAMES, SITTER_LABELS, gameCopy } from './data'
import { PIECE_COUNT, SINGLE_SQUARE } from './engine/pieces'
import { BOT_PAUSE_MS } from './useBotTurn'

const BOTS = Object.keys(BOT_BLURBS).length

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  render(
    <MemoryRouter>
      <FunModeProvider>
        <BoxedIn botSeed={20261225} />
      </FunModeProvider>
    </MemoryRouter>
  )
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const board = () => screen.getByRole('application')
const seat = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const singleSquare = () => button(PIECE_NAMES[SINGLE_SQUARE])
const isPressed = (element: HTMLElement) => element.getAttribute('aria-pressed') === 'true'

/** Puts your single square on your corner. */
function openGame() {
  fireEvent.click(singleSquare())
  fireEvent.keyDown(board(), { key: 'ArrowRight' })
  fireEvent.keyDown(board(), { key: 'Enter' })
}
const letBotsPlay = (moves = BOTS) => {
  for (let move = 0; move < moves; move++) act(() => vi.advanceTimersByTime(BOT_PAUSE_MS))
}

describe('Boxed In', () => {
  it('plays your move, lets the three bots answer, and gives you the turn back', () => {
    openGame()
    expect(screen.getByText(stageCopy.thinking)).toBeTruthy()
    letBotsPlay()
    expect(within(seat(gameCopy.you)).getByText(stageCopy.toPlay)).toBeTruthy()
    const tray = screen.getByRole('group', { name: gameCopy.yourPieces })
    expect(within(tray).getAllByRole('button')).toHaveLength(PIECE_COUNT)
    expect(button(gameCopy.pieceLabel(PIECE_NAMES[SINGLE_SQUARE], true, false)).disabled).toBe(true)
  })

  it('takes the bots’ replies back with your move', () => {
    openGame()
    letBotsPlay()
    fireEvent.click(button(stageCopy.undo))
    expect(singleSquare().disabled).toBe(false)
    expect(isPressed(singleSquare())).toBe(false)
    letBotsPlay()
    expect(within(seat(gameCopy.you)).getByText(stageCopy.toPlay)).toBeTruthy()
  })

  it('takes focus to the board when a piece is picked from the keyboard, and not from a pointer', () => {
    fireEvent.click(singleSquare(), { detail: 1 })
    expect(document.activeElement).not.toBe(board())
    fireEvent.click(singleSquare(), { detail: 0 })
    expect(document.activeElement).not.toBe(board())
    fireEvent.click(singleSquare(), { detail: 0 })
    expect(document.activeElement).toBe(board())
  })

  it('keeps the keyboard on the board after Place, which then greys out', () => {
    fireEvent.click(singleSquare())
    fireEvent.keyDown(board(), { key: 'ArrowRight' })
    button(gameCopy.place).focus()
    fireEvent.click(button(gameCopy.place), { detail: 0 })
    expect(button(gameCopy.place).disabled).toBe(true)
    expect(document.activeElement).toBe(board())
  })

  it('reads out where the arrow keys have put the piece', () => {
    fireEvent.click(singleSquare())
    fireEvent.keyDown(board(), { key: 'ArrowRight' })
    expect(screen.getByText(gameCopy.spot(1, 1, true))).toBeTruthy()
    fireEvent.keyDown(board(), { key: 'ArrowRight' })
    expect(screen.getByText(gameCopy.spot(1, 2, false))).toBeTruthy()
  })
})

describe('looking at one player', () => {
  const sprawler = SITTER_LABELS.sprawler

  it('shows their pieces, to look at only', () => {
    fireEvent.click(seat(sprawler))
    expect(isPressed(seat(sprawler))).toBe(true)
    const tray = screen.getByRole('group', { name: gameCopy.piecesOf(sprawler) })
    for (const piece of within(tray).getAllByRole<HTMLButtonElement>('button')) {
      expect(piece.disabled).toBe(true)
    }
  })

  it('goes back with a second click or the Show everyone button', () => {
    fireEvent.click(seat(sprawler))
    fireEvent.click(seat(sprawler))
    expect(isPressed(seat(sprawler))).toBe(false)
    fireEvent.click(seat(sprawler))
    fireEvent.click(button(gameCopy.showEveryone))
    expect(isPressed(seat(sprawler))).toBe(false)
  })

  it('goes back on Esc first, and only then puts the held piece back', () => {
    fireEvent.click(singleSquare())
    fireEvent.click(seat(sprawler))
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(isPressed(seat(sprawler))).toBe(false)
    expect(isPressed(singleSquare())).toBe(true)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(isPressed(singleSquare())).toBe(false)
  })

  it('goes back when you play, and stays through the bots’ turns', () => {
    fireEvent.click(singleSquare())
    fireEvent.keyDown(board(), { key: 'ArrowRight' })
    fireEvent.click(seat(sprawler))
    fireEvent.keyDown(board(), { key: 'Enter' })
    expect(isPressed(seat(sprawler))).toBe(false)
    fireEvent.click(seat(sprawler))
    letBotsPlay()
    expect(isPressed(seat(sprawler))).toBe(true)
  })
})

describe('changing the table', () => {
  it('says it starts a new game once one is under way, and does', () => {
    expect(screen.queryByText(gameCopy.restartNote)).toBeNull()
    openGame()
    letBotsPlay()
    expect(screen.getByText(gameCopy.restartNote)).toBeTruthy()

    fireEvent.click(button(stageCopy.settingsName(gameCopy.summary(1, 'intermediate'))))
    fireEvent.click(screen.getByRole('radio', { name: '4' }))
    expect(screen.queryByText(gameCopy.restartNote)).toBeNull()
    expect(within(seat('Blue')).getByText(stageCopy.toPlay)).toBeTruthy()
    expect(screen.queryByText(gameCopy.botsTitle)).toBeNull()
  })

  it('changes one seat from a menu that opens inside the sheet', () => {
    fireEvent.click(button(stageCopy.settingsName(gameCopy.summary(1, 'intermediate'))))
    fireEvent.click(screen.getByRole('combobox', { name: gameCopy.seatLabel('Red') }))
    const menu = screen.getByRole('listbox')
    expect(menu.closest('dialog')).not.toBeNull()
    fireEvent.click(within(menu).getByRole('option', { name: SITTER_LABELS.person }))
    expect(button(stageCopy.settingsName(gameCopy.summary(2, 'intermediate')))).toBeTruthy()
    expect(screen.getByTitle(gameCopy.showOnly('Red'))).toBeTruthy()
  })

  it('will not let the last person hand their seat to a bot', () => {
    fireEvent.click(button(stageCopy.settingsName(gameCopy.summary(1, 'intermediate'))))
    fireEvent.click(screen.getByRole('combobox', { name: gameCopy.seatLabel('Blue') }))
    for (const bot of ['sprawler', 'blocker', 'stacker'] as const) {
      const option = screen.getByRole('option', { name: SITTER_LABELS[bot] })
      expect(option.getAttribute('aria-disabled')).toBe('true')
    }
  })
})
