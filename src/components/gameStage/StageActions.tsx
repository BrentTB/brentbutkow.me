import { GearIcon } from './GearIcon'
import { HistoryDirection, HistoryIcon } from './HistoryIcon'
import { NewGameIcon } from './NewGameIcon'
import { stageCopy } from './stage-copy'
import styles from './StageActions.module.scss'

/** Undo, redo and new game: a local game's own controls. Online, a move belongs to both players. */
interface LocalControls {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  /** What Undo and Redo take back, on hover. */
  undoTitle: string
  redoTitle: string
  onNewGame: () => void
  /** The game is over, so New game reads "Play again" and stands out. */
  finished: boolean
}

/** An online game's room: its code on a pill that opens the sheet, and the host's start button. */
interface RoomControls {
  code: string | null
  /** Shown when this player may start the room's next game. */
  start?: { label: string; onStart: () => void }
}

interface StageActionsProps {
  local?: LocalControls
  room?: RoomControls
  /** What the settings are now, e.g. "2 players, 8×8". Shown on wide screens only. */
  summary: string
  onSettings: () => void
}

/** The game's actions. In the bar on a wide screen; docked to the bottom on a phone, in thumb reach. */
export function StageActions({ local, room, summary, onSettings }: StageActionsProps) {
  return (
    <div className={styles.actions}>
      {local !== undefined && (
        <>
          <button
            type="button"
            className={styles.iconButton}
            onClick={local.onUndo}
            disabled={!local.canUndo}
            aria-label={stageCopy.undo}
            title={local.undoTitle}
          >
            <HistoryIcon direction={HistoryDirection.back} />
            <span className={styles.phoneLabel}>{stageCopy.undo}</span>
          </button>
          <button
            type="button"
            className={styles.iconButton}
            onClick={local.onRedo}
            disabled={!local.canRedo}
            aria-label={stageCopy.redo}
            title={local.redoTitle}
          >
            <HistoryIcon direction={HistoryDirection.forward} />
            <span className={styles.phoneLabel}>{stageCopy.redo}</span>
          </button>
          <button
            type="button"
            className={styles.textButton}
            data-primary={local.finished || undefined}
            onClick={local.onNewGame}
          >
            <NewGameIcon />
            <span>{local.finished ? stageCopy.playAgain : stageCopy.newGame}</span>
          </button>
        </>
      )}
      {room?.start !== undefined && (
        <button
          type="button"
          className={styles.textButton}
          data-primary="true"
          onClick={room.start.onStart}
        >
          <NewGameIcon />
          <span>{room.start.label}</span>
        </button>
      )}
      {room !== undefined && (
        <button
          type="button"
          className={styles.roomPill}
          onClick={onSettings}
          aria-label={stageCopy.roomLabel(room.code)}
        >
          <span className={styles.roomTop}>
            <span className={styles.liveDot} data-live={room.code !== null || undefined} />
            <span className={styles.roomWord}>{stageCopy.room}</span>
            {room.code !== null && <span className={styles.roomCode}>{room.code}</span>}
          </span>
          <span className={styles.phoneLabel}>{stageCopy.room}</span>
        </button>
      )}
      <button
        type="button"
        className={styles.settingsButton}
        onClick={onSettings}
        aria-label={stageCopy.settingsName(summary)}
      >
        <GearIcon />
        <span className={styles.summary}>{summary}</span>
        <span className={styles.settingsLabel}>{stageCopy.settings}</span>
      </button>
    </div>
  )
}
