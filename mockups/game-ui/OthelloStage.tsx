import { useState } from 'react'
import {
  BoardSize,
  Difficulty,
  FlipSpeed,
  GameMode,
  MoveCommit,
  Player,
} from '../../src/projects/Othello/othello.types'
import {
  BOARD_SIZES,
  BOARD_SIZE_LABELS,
  DIFFICULTY_BLURBS,
  DIFFICULTY_LABELS,
  FLIP_SPEED_LABELS,
  MODE_LABELS,
  MOVE_COMMIT_LABELS,
} from '../../src/projects/Othello/data'
import { useGame } from '../../src/projects/Othello/useGame'
import { openingColour } from '../../src/projects/Othello/online'
import { Board } from '../../src/projects/Othello/components/Board/Board'
import { Actions, Field, MockState, Pills, Seat, SettingsSheet, SheetSection } from './parts'
import styles from './mockup.module.scss'

/** The lit seat's glow. Both read as white: the dark disc's own colour would vanish on the page. */
const TURN_RGB: Record<Player, string> = {
  [Player.dark]: '243, 239, 231',
  [Player.light]: '233, 227, 214',
}

const YOU_PLAY_LABELS: Record<Player, string> = {
  [Player.dark]: 'Dark, moves first',
  [Player.light]: 'Light',
}

function Disc({ player }: { player: Player }) {
  return <span className={styles.disc} data-player={player} aria-hidden="true" />
}

export function OthelloStage({ state }: { state: MockState }) {
  const [boardSize, setBoardSize] = useState<BoardSize>(BoardSize.standard)
  const [mode, setMode] = useState<GameMode>(GameMode.twoPlayer)
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.intermediate)
  const [youPlay, setYouPlay] = useState<Player>(Player.dark)
  const [flipSpeed, setFlipSpeed] = useState<FlipSpeed>(FlipSpeed.fast)
  const [commit, setCommit] = useState<MoveCommit>(MoveCommit.instant)
  const [names, setNames] = useState<Record<Player, string>>({
    [Player.dark]: 'Dark',
    [Player.light]: 'Light',
  })
  const [open, setOpen] = useState(false)

  const game = useGame(boardSize, null, Player.dark)
  const started = game.counts.dark + game.counts.light > 4
  const online = state === MockState.online || mode === GameMode.online
  const finished = state === MockState.win
  const winner = finished ? Player.dark : null

  const effectiveMode = state === MockState.online ? GameMode.online : mode
  const summary = [
    effectiveMode === GameMode.onePlayer
      ? `vs computer, ${DIFFICULTY_LABELS[difficulty].toLowerCase()}`
      : MODE_LABELS[effectiveMode],
    BOARD_SIZE_LABELS[boardSize],
  ].join(', ')

  const noteFor = (player: Player) => {
    if (finished) return player === winner ? 'wins' : null
    if (online) {
      if (player === game.currentPlayer) return <span className={styles.clock}>0:42</span>
      return <span className={styles.clockIdle}>1:00</span>
    }
    return player === game.currentPlayer ? 'to play' : null
  }

  const score = (player: Player) => (player === Player.dark ? game.counts.dark : game.counts.light)

  return (
    <section className={styles.stage} aria-label="Game">
      <div className={styles.bar}>
        <div className={styles.seatGroup}>
          <div className={styles.seats}>
            {[Player.dark, Player.light].map((player, index) => (
              <Seat
                key={player}
                side={index === 0 ? 'left' : 'right'}
                disc={<Disc player={player} />}
                name={online && player === Player.dark ? 'Brent' : names[player]}
                tag={online && player === Player.dark ? 'You' : undefined}
                score={score(player)}
                active={!finished && player === game.currentPlayer}
                won={player === winner}
                note={noteFor(player)}
                rgb={TURN_RGB[player]}
              />
            ))}
          </div>
          {/* Who is ahead, at a glance: dark grows from the left, light from the right. */}
          <div className={styles.meter} aria-hidden="true">
            <span
              className={styles.meterDark}
              style={{
                width: `${(100 * game.counts.dark) / (game.counts.dark + game.counts.light)}%`,
              }}
            />
          </div>
        </div>
        <Actions
          canUndo={game.canUndo}
          canRedo={game.canRedo}
          onUndo={game.undo}
          onRedo={game.redo}
          onNewGame={() => game.newGame(openingColour(), boardSize)}
          onSettings={() => setOpen(true)}
          summary={summary}
          finished={finished}
          online={state === MockState.online}
        />
      </div>

      <div className={styles.boardWrap}>
        <div className={styles.othelloFit}>
          <Board
            key={game.gameNumber}
            board={game.board}
            legalCells={game.legalCells}
            currentPlayer={game.currentPlayer}
            lastMove={game.lastMove}
            animated={game.animated}
            interactive={!finished}
            flipSpeed={flipSpeed}
            winner={winner}
            onPlay={game.playAt}
            playerName={(player) => names[player]}
          />
        </div>
      </div>

      <SettingsSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Game settings"
        footnote={started ? 'Changing the board or opponent starts a new game.' : undefined}
      >
        <SheetSection title="Match">
          <Field label="Opponent" marked={started}>
            <Pills
              label="Opponent"
              options={Object.values(GameMode)}
              value={effectiveMode}
              labels={{
                ...MODE_LABELS,
                [GameMode.onePlayer]: 'Computer',
                [GameMode.twoPlayer]: 'Pass and play',
              }}
              onChange={setMode}
            />
          </Field>
          {effectiveMode === GameMode.onePlayer && (
            <>
              <Field label="Difficulty" hint={DIFFICULTY_BLURBS[difficulty]}>
                <Pills
                  label="Difficulty"
                  options={Object.values(Difficulty)}
                  value={difficulty}
                  labels={DIFFICULTY_LABELS}
                  onChange={setDifficulty}
                />
              </Field>
              <Field label="You play">
                <Pills
                  label="You play"
                  options={[Player.dark, Player.light]}
                  value={youPlay}
                  labels={YOU_PLAY_LABELS}
                  onChange={setYouPlay}
                />
              </Field>
            </>
          )}
          <Field label="Board" marked={started}>
            <Pills
              label="Board"
              options={BOARD_SIZES}
              value={boardSize}
              labels={BOARD_SIZE_LABELS}
              onChange={(next) => {
                setBoardSize(next)
                game.resetGame(openingColour(), next)
              }}
            />
          </Field>
        </SheetSection>

        {effectiveMode === GameMode.online ? (
          <SheetSection title="Room">
            <div className={styles.roomCard}>
              <div>
                <span className={styles.roomCodeBig}>K7QX</span>
                <span className={styles.fieldHint}>You and Light are in. One minute a move.</span>
              </div>
              <button type="button" className={styles.textButton}>
                Copy invite
              </button>
            </div>
            <Field label="Your name">
              <input className={styles.nameInput} defaultValue="Brent" maxLength={14} />
            </Field>
            <Field label="Tapping a cell">
              <Pills
                label="Tapping a cell"
                options={Object.values(MoveCommit)}
                value={commit}
                labels={MOVE_COMMIT_LABELS}
                onChange={setCommit}
              />
            </Field>
            <button type="button" className={styles.leaveButton}>
              Leave room
            </button>
          </SheetSection>
        ) : (
          <SheetSection title="Players">
            {[Player.dark, Player.light].map((player) => (
              <label key={player} className={styles.nameRow}>
                <Disc player={player} />
                <input
                  className={styles.nameInput}
                  value={names[player]}
                  maxLength={14}
                  aria-label={`${player === Player.dark ? 'Dark' : 'Light'} player name`}
                  onChange={(event) => setNames({ ...names, [player]: event.target.value })}
                />
              </label>
            ))}
          </SheetSection>
        )}

        <SheetSection title="Display">
          <Field label="Flip speed">
            <Pills
              label="Flip speed"
              options={Object.values(FlipSpeed)}
              value={flipSpeed}
              labels={FLIP_SPEED_LABELS}
              onChange={setFlipSpeed}
            />
          </Field>
        </SheetSection>
      </SettingsSheet>
    </section>
  )
}
