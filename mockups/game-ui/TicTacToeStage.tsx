import { CSSProperties, PointerEvent, useCallback, useEffect, useRef, useState } from 'react'
import {
  Difficulty,
  GameMode,
  Player,
  PlayerProfile,
  ViewMode,
} from '../../src/projects/TicTacToe/tic-tac-toe.types'
import {
  DEFAULT_PLAYERS,
  DIFFICULTY_BLURBS,
  DIFFICULTY_LABELS,
  MODE_LABELS,
  PLAYER_COLOURS,
  VIEW_LABELS,
} from '../../src/projects/TicTacToe/data'
import { useGame } from '../../src/projects/TicTacToe/useGame'
import { useCamera } from '../../src/projects/TicTacToe/useCamera'
import { deckHeight, spacingFor } from '../../src/projects/TicTacToe/engine/geometry'
import { Board } from '../../src/projects/TicTacToe/components/Board/Board'
import { LayerRail } from '../../src/projects/TicTacToe/components/LayerRail/LayerRail'
import { useElementSize } from '../../src/components/utils/useElementSize'
import { useViewportHeight } from '../../src/components/utils/useViewportHeight'
import {
  Actions,
  Field,
  FitNote,
  MockState,
  Pills,
  Seat,
  SettingsSheet,
  SheetSection,
} from './parts'
import styles from './mockup.module.scss'

const RAIL_GUTTER = 14
/** Navbar + sticky bar + breathing room: what the board must leave of the window. */
const CHROME = 210

const STARTER_LABELS = { you: 'You', computer: 'Computer' } as const
type Starter = keyof typeof STARTER_LABELS

function Bead({ rgb }: { rgb: string }) {
  return (
    <span
      className={styles.bead}
      style={{ '--bead-rgb': rgb } as CSSProperties}
      aria-hidden="true"
    />
  )
}

export function TicTacToeStage({ state }: { state: MockState }) {
  const [view, setView] = useState<ViewMode>(ViewMode.orbit)
  const [mode, setMode] = useState<GameMode>(GameMode.twoPlayer)
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.medium)
  const [starter, setStarter] = useState<Starter>('you')
  const [players, setPlayers] = useState<Record<Player, PlayerProfile>>(DEFAULT_PLAYERS)
  const [pickedLayer, setPickedLayer] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const [wins] = useState<Record<Player, number>>({ [Player.one]: 2, [Player.two]: 1 })

  const game = useGame(null)
  const camera = useCamera(view)
  const viewportHeight = useViewportHeight()
  const stageRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const stage = useElementSize(stageRef)
  const rail = useElementSize(railRef)
  const reserved = rail.width + RAIL_GUTTER
  const spacing = spacingFor(
    view,
    Math.max(0, stage.width - reserved),
    Math.max(240, viewportHeight - CHROME)
  )
  const boardHeight = deckHeight(view, spacing)
  const focusedLayer = view === ViewMode.orbit ? pickedLayer : null

  const finished = state === MockState.win
  const online = state === MockState.online
  const winner = finished ? Player.one : null
  const shown = players[winner ?? game.currentPlayer]

  const { beginPointer, movePointer, endPointer, consumedDrag } = camera
  const toPointer = (event: PointerEvent<HTMLDivElement>) => ({
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
  })
  useEffect(() => {
    const release = (event: globalThis.PointerEvent) => endPointer(event.pointerId)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [endPointer])

  const handlePlay = useCallback(
    (index: number, fromKeyboard: boolean) => {
      if (consumedDrag(fromKeyboard) || finished) return
      game.playAt(index)
    },
    [consumedDrag, finished, game]
  )

  const effectiveMode = online ? GameMode.online : mode
  const summary =
    effectiveMode === GameMode.onePlayer
      ? `vs computer, ${DIFFICULTY_LABELS[difficulty].toLowerCase()}`
      : MODE_LABELS[effectiveMode]

  const noteFor = (player: Player) => {
    if (finished)
      return player === winner ? <FitNote full="wins, straight down a layer" short="wins" /> : null
    if (online) {
      return player === game.currentPlayer ? (
        <span className={styles.clock}>0:42</span>
      ) : (
        <span className={styles.clockIdle}>1:00</span>
      )
    }
    return player === game.currentPlayer ? 'to play' : null
  }

  return (
    <section className={styles.stage} aria-label="Game">
      <div className={styles.bar}>
        <div className={styles.seats}>
          {[Player.one, Player.two].map((player, index) => (
            <Seat
              key={player}
              side={index === 0 ? 'left' : 'right'}
              disc={<Bead rgb={players[player].rgb} />}
              name={players[player].name}
              tag={online && player === Player.one ? 'You' : undefined}
              score={wins[player] + (player === winner ? 1 : 0)}
              active={!finished && player === game.currentPlayer}
              won={player === winner}
              note={noteFor(player)}
              rgb={players[player].rgb}
            />
          ))}
        </div>
        <Actions
          canUndo={game.canUndo}
          canRedo={game.canRedo}
          onUndo={game.undo}
          onRedo={game.redo}
          onNewGame={() => {
            game.newGame()
            setPickedLayer(null)
          }}
          onSettings={() => setOpen(true)}
          summary={summary}
          finished={finished}
          online={online}
        />
      </div>

      <div className={styles.boardWrap}>
        <div className={styles.tttArea}>
          <div
            className={styles.tttBoard}
            style={{ height: `${boardHeight}px`, '--bead-rgb': shown.rgb } as CSSProperties}
          >
            <Board
              board={game.board}
              win={game.win}
              locked={finished}
              focusedLayer={focusedLayer}
              lastMove={game.lastMove}
              players={players}
              mode={view}
              camera={camera.camera}
              spacing={spacing}
              shift={reserved / 2}
              turnRgb={shown.rgb}
              isDragging={camera.isDragging}
              stageRef={stageRef}
              onPlay={handlePlay}
              onPointerDown={(event) => {
                if (event.target instanceof Element && event.target.closest('[data-rail]')) return
                beginPointer(toPointer(event))
              }}
              onPointerMove={(event) => movePointer(toPointer(event))}
              onPointerEnd={(event) => endPointer(event.pointerId)}
            >
              <LayerRail
                focusedLayer={focusedLayer}
                mode={view}
                camera={camera.camera}
                spacing={spacing}
                stageHeight={boardHeight}
                railRef={railRef}
                selectable={view === ViewMode.orbit}
                onFocusLayer={(layer) =>
                  setPickedLayer((current) => (current === layer ? null : layer))
                }
              />
            </Board>
          </div>

          {/* View is a board control, so it sits on the board, not in a settings list. */}
          <div className={styles.viewDock}>
            <Pills
              label="View"
              options={Object.values(ViewMode)}
              value={view}
              labels={VIEW_LABELS}
              onChange={setView}
            />
            {view === ViewMode.orbit && <span className={styles.dockHint}>Drag to turn</span>}
          </div>
        </div>
      </div>

      <SettingsSheet open={open} onClose={() => setOpen(false)} title="Game settings">
        <SheetSection title="Match">
          <Field label="Opponent">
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
              <Field label="First move">
                <Pills
                  label="First move"
                  options={['you', 'computer'] as Starter[]}
                  value={starter}
                  labels={STARTER_LABELS}
                  onChange={setStarter}
                />
              </Field>
            </>
          )}
        </SheetSection>

        <SheetSection title="Players">
          {[Player.one, Player.two].map((player) => (
            <div key={player} className={styles.playerRow}>
              <label className={styles.nameRow}>
                <Bead rgb={players[player].rgb} />
                <input
                  className={styles.nameInput}
                  value={players[player].name}
                  maxLength={14}
                  aria-label={`Player ${player === Player.one ? 1 : 2} name`}
                  onChange={(event) =>
                    setPlayers({
                      ...players,
                      [player]: { ...players[player], name: event.target.value },
                    })
                  }
                />
              </label>
              <div className={styles.swatches} role="radiogroup" aria-label="Colour">
                {PLAYER_COLOURS.map((colour) => {
                  const other = players[player === Player.one ? Player.two : Player.one].rgb
                  return (
                    <button
                      key={colour.id}
                      type="button"
                      role="radio"
                      aria-checked={players[player].rgb === colour.rgb}
                      aria-label={colour.name}
                      disabled={other === colour.rgb}
                      className={styles.swatch}
                      style={{ '--bead-rgb': colour.rgb } as CSSProperties}
                      onClick={() =>
                        setPlayers({
                          ...players,
                          [player]: { ...players[player], rgb: colour.rgb },
                        })
                      }
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </SheetSection>
      </SettingsSheet>
    </section>
  )
}
