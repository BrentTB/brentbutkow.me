import { MouseEvent, ReactNode, useMemo, useRef, useState } from 'react'
import { useBeatComputerTrophy } from '../../achievements/useBeatComputerTrophy'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { Seat, SeatSide } from '../../components/gameStage/Seat'
import { StageActions } from '../../components/gameStage/StageActions'
import { stageCopy } from '../../components/gameStage/stage-copy'
import { useFunMode } from '../../contexts/useFunMode'
import { placeablePieces } from './engine/board'
import { Difficulty } from './engine/bots'
import { isOver, placedPieces, scores, turnOf, winners } from './engine/game'
import { Board } from './components/Board/Board'
import { boardScene } from './components/Board/board-scene'
import { ColourMark } from './components/ColourMark/ColourMark'
import { ScoreList } from './components/ScoreList/ScoreList'
import { TableSettings } from './components/TableSettings/TableSettings'
import { Tray } from './components/Tray/Tray'
import { COLOUR_NAMES, SITTER_LABELS, gameCopy } from './data'
import { SEAT_LOOKS } from './seat-looks'
import { DEFAULT_SEATING, Seating, Sitter, countPeople, isBot, nextPerson } from './seating'
import { useBotTurn } from './useBotTurn'
import { useGame } from './useGame'
import { useGameKeys } from './useGameKeys'
import { useHeldPiece } from './useHeldPiece'
import styles from './BoxedIn.module.scss'

/** The seats above and below the board, left then right: each sits by the corner its colour starts in. */
const SEATS_ABOVE = [0, 1] as const
const SEATS_BELOW = [3, 2] as const

/* Primes, so no two turns of any two games in a session share a seed. */
const GAME_STRIDE = 7919
const TURN_STRIDE = 104_729

interface BoxedInProps {
  /** Seeds the bots. A test pins it; left out, a fresh seed is drawn per visit. */
  botSeed?: number
}

export function BoxedIn({ botSeed }: BoxedInProps = {}) {
  const { isFunMode } = useFunMode()
  const [seating, setSeating] = useState<Seating>(DEFAULT_SEATING)
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.intermediate)
  const [sheetOpen, setSheetOpen] = useState(false)
  /** The player being looked at on their own, or null for everyone. */
  const [focus, setFocus] = useState<number | null>(null)

  const { game, gameNumber, play, newGame, resetGame, undo, redo, canUndo, canRedo } =
    useGame(seating)
  const over = isOver(game)
  const turn = turnOf(game)
  const sitter = seating[turn]
  const mover = over || isBot(sitter) ? null : turn

  const sessionSeed = useRef<number>()
  if (sessionSeed.current === undefined) {
    sessionSeed.current = botSeed ?? Math.floor(Math.random() * 2 ** 31)
  }
  useBotTurn({
    game,
    personality: !over && isBot(sitter) ? sitter : null,
    difficulty,
    seed: sessionSeed.current + gameNumber * GAME_STRIDE + game.moves.length * TURN_STRIDE,
    play,
  })

  const hand = useHeldPiece(game, mover !== null)
  const { held, placement } = hand

  const boardRef = useRef<HTMLCanvasElement>(null)
  /** Picks a piece up. From the keyboard, focus follows it to the board, where the arrow keys aim it. */
  const pick = (piece: number, byKeyboard: boolean) => {
    const isPutBack = held?.piece === piece
    hand.pick(piece)
    if (byKeyboard && !isPutBack) boardRef.current?.focus()
  }
  const placeHeld = () => {
    if (placement === null) return
    setFocus(null)
    hand.drop()
    play(placement)
  }
  /** Pressing a button that then goes away would leave the keyboard nowhere, so focus moves to the board. */
  const keepFocus = (event: MouseEvent) => {
    if (event.detail === 0) boardRef.current?.focus()
  }
  const escape = () => {
    if (focus !== null) setFocus(null)
    else hand.drop()
  }
  useGameKeys({ onTurn: hand.turn, onFlip: hand.flip, onEscape: escape })

  /** Runs a step that changes the whole board: nobody stays singled out, and no piece stays in hand. */
  const afresh = (step: () => void) => () => {
    setFocus(null)
    hand.drop()
    step()
  }
  const changeSeating = (next: Seating) => {
    setFocus(null)
    setSeating(next)
    resetGame()
  }

  const people = countPeople(seating)
  const names = seating.map((who, seat) =>
    who !== Sitter.person ? SITTER_LABELS[who] : people === 1 ? gameCopy.you : COLOUR_NAMES[seat]
  )
  /* Two seats can hold the same bot, so read out, a bot's name comes with its colour. */
  const spokenNames = seating.map((who, seat) =>
    isBot(who) ? `${names[seat]} (${COLOUR_NAMES[seat]})` : names[seat]
  )

  const seatScores = scores(game)
  const top = winners(game)
  const soleWinner = top.length === 1 ? top[0] : null
  useBeatComputerTrophy(
    people === 1 ? Sitter.sprawler : null,
    soleWinner === null ? null : isBot(seating[soleWinner]) ? Sitter.sprawler : Sitter.person
  )

  const scene = useMemo(
    () => boardScene({ game, seating, focus, mover, held }),
    [game, seating, focus, mover, held]
  )
  const placeable = useMemo(
    () => (mover === null ? null : placeablePieces(game, mover)),
    [game, mover]
  )

  const resultOf = (called: readonly string[]) =>
    top.length > 1
      ? gameCopy.tie(top.map((seat) => called[seat]))
      : gameCopy.wins(called[soleWinner ?? 0])

  const lastPlaced = useMemo(() => placedPieces(game).at(-1), [game])
  const status = [
    lastPlaced && gameCopy.placed(spokenNames[lastPlaced.seat], lastPlaced.cells.length),
    over ? resultOf(spokenNames) : gameCopy.turn(spokenNames[turn]),
  ]
    .filter(Boolean)
    .join(' ')

  const seatNote = (seat: number): string | undefined => {
    if (top.includes(seat)) return top.length > 1 ? stageCopy.draw : stageCopy.wins
    if (game.out[seat]) return seatScores[seat].left === 0 ? gameCopy.allPlaced : gameCopy.noMoves
    if (seat === turn) return isBot(seating[seat]) ? stageCopy.thinking : stageCopy.toPlay
    return isBot(seating[seat]) ? gameCopy.bot : undefined
  }

  const renderSeats = (seats: readonly [number, number]): ReactNode => (
    <div className={styles.seats}>
      {seats.map((seat, index) => (
        <div
          key={seat}
          className={styles.seat}
          data-faded={(focus !== null && focus !== seat) || undefined}
        >
          <Seat
            side={index === 0 ? SeatSide.left : SeatSide.right}
            mirrored={index === 1}
            disc={<ColourMark seat={seat} />}
            name={names[seat]}
            score={seatScores[seat].points}
            active={!over && seat === turn}
            won={top.includes(seat)}
            note={seatNote(seat)}
            rgb={SEAT_LOOKS[seat].rgb}
            select={{
              isSelected: focus === seat,
              onSelect: () => setFocus(focus === seat ? null : seat),
              title: focus === seat ? gameCopy.showEveryone : gameCopy.showOnly(names[seat]),
            }}
          />
        </div>
      ))}
    </div>
  )

  /* Whose pieces are in the tray: the player being looked at, else the person playing now or next. */
  const shown = focus ?? nextPerson(game, seating)
  const isPicking = mover !== null && shown === mover
  const showScores = over && focus === null
  const isFirstPiece = mover !== null && seatScores[mover].points === 0

  const heading = showScores
    ? resultOf(names)
    : names[shown] === gameCopy.you
      ? gameCopy.yourPieces
      : gameCopy.piecesOf(names[shown])
  const hint = showScores
    ? gameCopy.scoring
    : isPicking
      ? held !== null
        ? gameCopy.aimHint
        : isFirstPiece
          ? gameCopy.firstPickHint
          : gameCopy.pickHint
      : focus !== null
        ? game.out[focus]
          ? gameCopy.focusOutHint
          : gameCopy.focusHint
        : gameCopy.waiting(names[turn])

  return (
    <PageLayout>
      <PageHeader title={gameCopy.title}>
        {isFunMode ? gameCopy.taglineFun : gameCopy.tagline}
      </PageHeader>

      <div className={styles.table}>
        <div className={styles.boardColumn}>
          {renderSeats(SEATS_ABOVE)}
          <Board
            canvasRef={boardRef}
            scene={scene}
            label={gameCopy.boardLabel(game.table.size)}
            isHolding={held !== null}
            onAim={hand.aim}
            onNudge={hand.nudge}
            onPlace={placeHeld}
          />
          {renderSeats(SEATS_BELOW)}
        </div>

        <section className={styles.panel} aria-label={heading}>
          <div className={styles.actions}>
            <StageActions
              local={{
                canUndo,
                canRedo,
                onUndo: afresh(undo),
                onRedo: afresh(redo),
                undoTitle: gameCopy.undoTitle,
                redoTitle: gameCopy.redoTitle,
                onNewGame: afresh(newGame),
                finished: over,
              }}
              summary={gameCopy.summary(people, difficulty)}
              onSettings={() => setSheetOpen(true)}
            />
          </div>
          <div className={styles.heading}>
            <h2 className={styles.title}>{heading}</h2>
            {focus !== null && (
              <button
                type="button"
                className={styles.quiet}
                onClick={(event) => {
                  keepFocus(event)
                  setFocus(null)
                }}
              >
                {gameCopy.showEveryone}
              </button>
            )}
            <p className={styles.hint}>{hint}</p>
          </div>
          {!over && (
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.control}
                onClick={hand.turn}
                disabled={held === null}
              >
                {gameCopy.rotate}
                <kbd aria-hidden="true">R</kbd>
              </button>
              <button
                type="button"
                className={styles.control}
                onClick={hand.flip}
                disabled={held === null}
              >
                {gameCopy.flip}
                <kbd aria-hidden="true">F</kbd>
              </button>
              <button
                type="button"
                className={styles.control}
                data-primary
                onClick={(event) => {
                  keepFocus(event)
                  placeHeld()
                }}
                disabled={placement === null}
              >
                {gameCopy.place}
              </button>
            </div>
          )}
          {showScores ? (
            <ScoreList scores={seatScores} names={names} />
          ) : (
            <Tray
              seat={shown}
              hand={game.hands[shown]}
              label={heading}
              placeable={isPicking ? placeable : null}
              held={held}
              onPick={pick}
            />
          )}
        </section>
      </div>

      <p className={styles.visuallyHidden} aria-live="polite">
        {status}
      </p>
      <p className={styles.visuallyHidden} aria-live="polite">
        {held?.spot && held.byKeyboard
          ? gameCopy.spot(held.spot.y + 1, held.spot.x + 1, held.fits)
          : ''}
      </p>

      <TableSettings
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        started={game.moves.length > 0}
        seating={seating}
        onSeating={changeSeating}
        difficulty={difficulty}
        onDifficulty={setDifficulty}
      />
    </PageLayout>
  )
}
