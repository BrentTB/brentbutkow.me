import { FormEvent, useEffect, useRef, useState } from 'react'
import { ROOM_CODE_LENGTH, roomInviteUrl } from '../room-code'
import { RoomChange, RoomStatus, Seat, SeatInfo, SeatProfile } from '../multiplayer.types'
import { Connection, OnlineRoom } from '../useOnlineRoom'
import { cssVars } from '../../utils/css-vars'
import { OnlineCopy } from '../online-copy'
import { LeaveIcon } from './LeaveIcon'
import { roomStartLabel } from '../room-start'
import { RoomSettings } from './RoomSettings'
import { BoardSizeOption, RoomSettingsDialog } from './RoomSettingsDialog'
import styles from './OnlinePanel.module.scss'

/** How long "Copied" stays on the button before it goes back to offering the link. */
const COPIED_FEEDBACK_MS = 2000

/**
 * A room code as the server issues them: letters and digits, upper case. Applied as it is typed, so a
 * pasted code with a stray space is not clipped to five characters by the field's own length limit.
 */
const sanitiseCode = (raw: string) => raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase()

/** What a room opens on before anyone touches the settings: you first, no clock, code only. */
const STANDARD_OPTIONS: RoomChange = {
  firstSeat: Seat.first,
  isOpen: false,
  moveLimitSeconds: null,
}

interface OnlinePanelProps {
  room: OnlineRoom<number>
  /** The local player's name and colour, sent when creating, joining or matchmaking. */
  profile: SeatProfile
  /** A code pulled from an invite link, prefilling the join field. */
  initialCode?: string
  /** The game's wording, so the shared panel reads in the game's own voice. */
  copy: OnlineCopy
  /** Longest a name may be, capped again here since the opponent's name arrives from the server. */
  maxNameLength: number
  /**
   * The swatch colour for a seat, as comma-separated rgb. A game where players pick a colour returns
   * the stored one; a game with fixed colours (Othello) derives it from the seat and who opens.
   */
  seatSwatchRgb: (entry: SeatInfo, firstSeat: Seat) => string
  /** Board sizes the settings dialog may pick from, for a game whose size can change. */
  boardSizes?: readonly BoardSizeOption[]
}

/**
 * Set up a room or join one, then show the code, both players and the room's terms. Sits under a
 * heading of the page's own; the game's bar shows whose move it is and the clock.
 */
export function OnlinePanel({
  room,
  profile,
  initialCode = '',
  copy,
  maxNameLength,
  seatSwatchRgb,
  boardSizes,
}: OnlinePanelProps) {
  const [code, setCode] = useState(() => sanitiseCode(initialCode))
  const [copied, setCopied] = useState(false)
  /* The settings dialog is the only place settings are edited: shut, nothing is pending anywhere. */
  const [editing, setEditing] = useState(false)

  // Follows the code the page supplies, so an invite fills the field and leaving a room empties it.
  useEffect(() => setCode(sanitiseCode(initialCode)), [initialCode])

  // Every code the server issues is this long, so a shorter one cannot match a room.
  const codeComplete = code.length === ROOM_CODE_LENGTH
  const connecting = room.connection === Connection.connecting

  const submitJoin = (event: FormEvent) => {
    event.preventDefault()
    if (codeComplete) void room.join(code, profile)
  }

  /* Held so the panel can drop it: switching out of online mode unmounts this inside the two seconds. */
  const copiedTimer = useRef<number>()
  useEffect(() => () => window.clearTimeout(copiedTimer.current), [])

  const copyLink = async () => {
    if (room.code === null) return
    try {
      await navigator.clipboard.writeText(roomInviteUrl(room.code))
      setCopied(true)
      window.clearTimeout(copiedTimer.current)
      copiedTimer.current = window.setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS)
    } catch {
      // Clipboard access can be denied; the code is on screen to type by hand.
    }
  }

  if (room.connection === Connection.connected) {
    const running = room.status === RoomStatus.active
    const finished = room.status === RoomStatus.finished
    const opponent = room.seats.find((seat) => seat.seat !== room.mySeat)
    const opponentName = (opponent?.name.trim() ?? '').slice(0, maxNameLength)
    /* Who the room is waiting on. A finished room says nothing: the result is on the seats, and a seat
       somebody walked out of has its own note below. */
    const waiting = !finished && !room.opponentLeft && !room.opponentPresent

    return (
      <div className={styles.panel}>
        {/* Code and the button that shares it on one line: they are the same errand. */}
        <div className={styles.codeRow}>
          <span className={styles.codeLabel}>{copy.yourCode}</span>
          <span className={styles.code}>{room.code}</span>
          <button type="button" className={styles.copy} onClick={copyLink}>
            {copied ? copy.copied : copy.copyLink}
          </button>
        </div>

        {/* Both seats as the room knows them, so a colour or name change is visibly shared. */}
        <ul className={styles.seats}>
          {room.seats.map((entry) => (
            <li key={entry.seat} className={styles.seat} data-away={!entry.joined || undefined}>
              <span
                className={styles.swatch}
                style={cssVars({ '--seat-rgb': seatSwatchRgb(entry, room.firstSeat) })}
                aria-hidden="true"
              />
              <span className={styles.seatName}>
                {/* Capped here as well as in the field: the name arrives from the server, and the other
                    player's client is not something this row can take at its word. */}
                {entry.name.trim().slice(0, maxNameLength) || copy.unnamed}
                {entry.seat === room.mySeat && <span className={styles.mine}> {copy.youTag}</span>}
              </span>
            </li>
          ))}
        </ul>

        {waiting && (
          <p className={styles.status} aria-live="polite">
            {copy.waiting}
          </p>
        )}

        {room.opponentLeft && (
          <p className={styles.note} role="status">
            {/* Somebody who never typed a name has no name to put in the sentence, so it is reworded
                rather than reading "No name yet left the room". */}
            {opponentName === '' ? copy.opponentLeftUnnamed : copy.opponentLeft(opponentName)}
          </p>
        )}

        {/* The terms this room runs under, so a game you were matched into is never a mystery. Read-only
            for both players: changing them goes through the dialog, on confirm. */}
        {!running && (
          <>
            <RoomSettings
              firstSeat={room.firstSeat}
              moveLimitSeconds={room.moveLimitSeconds}
              isOpen={room.isOpen}
              cellCount={room.cellCount}
              mySeat={room.mySeat ?? undefined}
              copy={copy}
            />
            {room.canChangeSettings && (
              <button type="button" className={styles.secondary} onClick={() => setEditing(true)}>
                {copy.editSettings}
              </button>
            )}
          </>
        )}

        {/* Nothing starts on its own: the same button opens the first game and every one after it. */}
        {room.canStart && (
          <>
            <button type="button" className={styles.action} onClick={() => void room.start()}>
              {roomStartLabel(room, copy)}
            </button>
            <p className={styles.hint}>{copy.startHint}</p>
          </>
        )}

        {!running && !room.canStart && room.opponentPresent && (
          <p className={styles.hint}>{copy.waitingToStart}</p>
        )}

        {editing && (
          <RoomSettingsDialog
            options={{
              firstSeat: room.firstSeat,
              isOpen: room.isOpen,
              moveLimitSeconds: room.moveLimitSeconds,
              // Only carry the size for a game that can change it, so others keep the plain triple.
              ...(boardSizes ? { cellCount: room.cellCount } : {}),
            }}
            confirmLabel={copy.saveSettings}
            copy={copy}
            boardSizes={boardSizes}
            onCancel={() => setEditing(false)}
            onConfirm={(next) => {
              setEditing(false)
              void room.changeSettings(next)
            }}
          />
        )}

        {room.error !== null && (
          <p className={styles.error} role="alert">
            {room.error}
          </p>
        )}

        <button type="button" className={styles.leave} onClick={room.leave}>
          <LeaveIcon />
          {copy.leave}
        </button>
      </div>
    )
  }

  return (
    <div className={styles.panel}>
      <p className={styles.intro}>{copy.intro}</p>
      {/* While connecting the controls stay in place, only disabled: swapping them for a one-line status
          would shrink the settings sheet and drop its scroll to the top, so a refused code would leave
          the player back at the top of the sheet. */}
      {/* Two ways in, kept apart: open a room of your own, or get into somebody else's. Opening one asks
          about its settings first, in the dialog. */}
      <div className={styles.block}>
        <h3 className={styles.blockTitle}>{copy.createTitle}</h3>
        <button
          type="button"
          className={styles.action}
          disabled={connecting}
          onClick={() => setEditing(true)}
        >
          {copy.create}
        </button>
      </div>

      <div className={styles.block}>
        <h3 className={styles.blockTitle}>{copy.joinTitle}</h3>
        <button
          type="button"
          className={styles.action}
          disabled={connecting}
          onClick={() => void room.findGame(profile, STANDARD_OPTIONS)}
        >
          {copy.findGame}
        </button>
        <p className={styles.hint}>{copy.findHint}</p>

        <form className={styles.joinRow} onSubmit={submitJoin}>
          <label className={styles.codeLabel} htmlFor="room-code">
            {copy.codeLabel}
          </label>
          <div className={styles.joinControls}>
            <input
              id="room-code"
              className={styles.input}
              value={code}
              onChange={(event) => setCode(sanitiseCode(event.target.value))}
              placeholder={copy.codePlaceholder}
              maxLength={ROOM_CODE_LENGTH}
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className={styles.action} disabled={!codeComplete || connecting}>
              {copy.join}
            </button>
          </div>
        </form>
      </div>

      {editing && (
        <RoomSettingsDialog
          options={
            boardSizes ? { ...STANDARD_OPTIONS, cellCount: room.cellCount } : STANDARD_OPTIONS
          }
          confirmLabel={copy.openRoom}
          copy={copy}
          boardSizes={boardSizes}
          onCancel={() => setEditing(false)}
          onConfirm={(next) => {
            setEditing(false)
            void room.create(profile, next)
          }}
        />
      )}

      {connecting && (
        <p className={styles.status} role="status">
          {copy.connecting}
        </p>
      )}
      {room.error !== null && (
        <p className={styles.error} role="alert">
          {room.error}
        </p>
      )}
    </div>
  )
}
