import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react'
import {
  HistoryDirection,
  HistoryIcon,
} from '../../src/projects/TicTacToe/components/HistoryIcon/HistoryIcon'
import { NewGameIcon } from '../../src/projects/TicTacToe/components/NewGameIcon/NewGameIcon'
import styles from './mockup.module.scss'

export const MockState = { playing: 'playing', win: 'win', online: 'online' } as const
export type MockState = (typeof MockState)[keyof typeof MockState]

/** Keeps --nav-h in step with the real navbar, so the sticky bar sits right under it. */
export function useNavHeight() {
  useEffect(() => {
    const header = document.querySelector('header')
    if (!header) return
    const apply = () =>
      document.documentElement.style.setProperty('--nav-h', `${header.offsetHeight}px`)
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])
}

function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

interface SeatProps {
  disc: ReactNode
  name: string
  /** The big number on the right: a disc count, or a running win tally. */
  score?: number
  active: boolean
  won?: boolean
  /** Under the name: "to play", "thinking", "wins", a clock. */
  note?: ReactNode
  tag?: string
  /** The seat's colour, for the glow on the active seat. */
  rgb: string
  side: 'left' | 'right'
}

/** One player at the table: disc, name, score. The lit seat is whose turn it is. */
export function Seat({ disc, name, score, active, won, note, tag, rgb, side }: SeatProps) {
  return (
    <div
      className={styles.seat}
      data-active={active || undefined}
      data-won={won || undefined}
      data-side={side}
      style={{ '--seat-rgb': rgb } as CSSProperties}
    >
      {disc}
      <span className={styles.seatText}>
        <span className={styles.seatName}>
          {name}
          {tag && <span className={styles.seatTag}>{tag}</span>}
        </span>
        <span className={styles.seatNote}>{note ?? ' '}</span>
      </span>
      {score !== undefined && <span className={styles.seatScore}>{score}</span>}
    </div>
  )
}

interface ActionsProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onNewGame: () => void
  onSettings: () => void
  summary: string
  finished: boolean
  online: boolean
}

/** Undo, redo, new game and settings. Desktop: in the sticky bar. Phone: pinned to the bottom. */
export function Actions(props: ActionsProps) {
  const { canUndo, canRedo, onUndo, onRedo, onNewGame, onSettings, summary, finished, online } =
    props
  return (
    <div className={styles.actions}>
      {!online && (
        <>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Z)"
          >
            <HistoryIcon direction={HistoryDirection.back} />
            <span className={styles.phoneLabel}>Undo</span>
          </button>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Shift+Z)"
          >
            <HistoryIcon direction={HistoryDirection.forward} />
            <span className={styles.phoneLabel}>Redo</span>
          </button>
          <button
            type="button"
            className={styles.textButton}
            data-primary={finished || undefined}
            onClick={onNewGame}
          >
            <NewGameIcon />
            <span>{finished ? 'Play again' : 'New game'}</span>
          </button>
        </>
      )}
      {online && <RoomPill onClick={onSettings} />}
      <button type="button" className={styles.settingsButton} onClick={onSettings}>
        <GearIcon />
        <span className={styles.summary}>{summary}</span>
        <span className={styles.phoneLabel}>Settings</span>
      </button>
    </div>
  )
}

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footnote?: string
}

/** Settings as a side sheet (desktop) or bottom sheet (phone). A real modal: focus trapped, Esc closes. */
export function SettingsSheet({ open, onClose, title, children, footnote }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className={styles.sheet}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-labelledby="sheet-title"
    >
      <div className={styles.sheetInner}>
        <div className={styles.sheetHead}>
          <h2 id="sheet-title" className={styles.sheetTitle}>
            {title}
          </h2>
          <button type="button" className={styles.doneButton} onClick={onClose}>
            Done
          </button>
        </div>
        <div className={styles.sheetBody}>{children}</div>
        {footnote && (
          <p className={styles.footnote}>
            <span className={styles.mark} aria-hidden="true">
              *{' '}
            </span>
            {footnote}
          </p>
        )}
      </div>
    </dialog>
  )
}

export function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      {children}
    </section>
  )
}

export function Field({
  label,
  hint,
  marked = false,
  children,
}: {
  label: string
  hint?: string
  /** Points at the sheet's footnote: this setting starts a new game. */
  marked?: boolean
  children: ReactNode
}) {
  return (
    <div className={styles.field}>
      <span className={styles.fieldLabel}>
        {label}
        {marked && (
          <span className={styles.mark} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </span>
      {children}
      {hint && <span className={styles.fieldHint}>{hint}</span>}
    </div>
  )
}

interface PillsProps<T extends string | number> {
  label: string
  options: readonly T[]
  value: T
  labels: Record<T, string>
  onChange: (value: T) => void
}

export function Pills<T extends string | number>({
  label,
  options,
  value,
  labels,
  onChange,
}: PillsProps<T>) {
  return (
    <div className={styles.pills} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={option === value}
          onClick={() => onChange(option)}
        >
          {labels[option]}
        </button>
      ))}
    </div>
  )
}

/** The room, in place of the online panel's big block. On a phone it is a dock cell like the rest. */
function RoomPill({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={styles.roomPill} onClick={onClick} aria-label="Room K7QX">
      <span className={styles.roomTop}>
        <span className={styles.liveDot} aria-hidden="true" />
        <span className={styles.roomWord}>Room</span>
        <span className={styles.roomCode}>K7QX</span>
      </span>
      <span className={styles.phoneLabel}>Room</span>
    </button>
  )
}

/**
 * The full note when it fits on one line, else the short one. A hidden copy of the full text is
 * measured against the space, so it switches back as soon as there is room again.
 */
export function FitNote({ full, short }: { full: string; short: string }) {
  const boxRef = useRef<HTMLSpanElement>(null)
  const probeRef = useRef<HTMLSpanElement>(null)
  const [fits, setFits] = useState(true)
  useEffect(() => {
    const box = boxRef.current
    const probe = probeRef.current
    if (!box || !probe) return
    const measure = () => setFits(probe.offsetWidth <= box.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [full])
  return (
    <span ref={boxRef} className={styles.fitNote}>
      <span ref={probeRef} className={styles.fitProbe} aria-hidden="true">
        {full}
      </span>
      {fits ? full : short}
    </span>
  )
}

/** Mockup-only: switches game and state. Not part of the design. */
export function MockSwitcher({
  game,
  state,
  onState,
}: {
  game: string
  state: MockState
  onState: (state: MockState) => void
}) {
  return (
    <div className={styles.switcher} aria-label="Mockup controls">
      <span className={styles.switcherTag}>Mockup</span>
      <button
        type="button"
        aria-current={game === 'othello' || undefined}
        onClick={() => (window.location.search = '?game=othello')}
      >
        Othello
      </button>
      <button
        type="button"
        aria-current={game === 'ttt' || undefined}
        onClick={() => (window.location.search = '?game=ttt')}
      >
        4×4×4
      </button>
      <span className={styles.switcherRule} />
      {Object.values(MockState).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={state === option}
          onClick={() => onState(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}
