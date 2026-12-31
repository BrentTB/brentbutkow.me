import { CSSProperties, useEffect, useRef, useState } from 'react'
import { ARROW_CODES, cheats, refusalOf } from '../../cheats/cheat-codes'
import { clearRefusal } from '../../cheats/cheat-state'
import {
  activateCheat,
  activateRandomCheat,
  updateCheatState,
  useCheatState,
} from '../../cheats/cheat-store'
import { useFunMode } from '../../contexts/useFunMode'
import { TERMINAL_PROMPT } from '../../data/terminal-prompt'
import styles from './CheatRefusal.module.scss'
import { SwitchToFun } from './SwitchToFun'

/** How far the popup counts, a second at a time, before it goes. */
export const REFUSAL_SECONDS = 5
export const SECOND_MS = 1000

type PopupProps = {
  typed: string
  title: string
  reply: string
  onGoFun: () => void
}

/** Counts itself out, and holds the count while the pointer or keyboard focus is on it. */
function Popup({ typed, title, reply, onGoFun }: PopupProps) {
  const [second, setSecond] = useState(1)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (held) return
    const timer = setTimeout(() => {
      if (second < REFUSAL_SECONDS) setSecond(second + 1)
      else updateCheatState(clearRefusal)
    }, SECOND_MS)
    return () => clearTimeout(timer)
  }, [second, held])

  return (
    <div
      className={styles.popup}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className={styles.titleBar}>
        <button
          type="button"
          className={styles.close}
          aria-label="Close"
          onClick={() => updateCheatState(clearRefusal)}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
        <span aria-hidden="true">{title}</span>
        {/* Hidden from screen readers, which would read out every second. */}
        <span className={styles.count} aria-hidden="true">
          {second}/{REFUSAL_SECONDS}
        </span>
      </div>
      <div className={styles.screen}>
        <p className={styles.command} aria-hidden="true">
          <span className={styles.prompt}>{TERMINAL_PROMPT}</span>
          <span className={styles.typed} style={{ '--letters': typed.length } as CSSProperties}>
            {typed}
          </span>
        </p>
        <p className={styles.reply}>{reply}</p>
        <SwitchToFun className={styles.switch} onClick={onGoFun} />
      </div>
    </div>
  )
}

/**
 * The terminal popup a cheat code gets in Professional mode, with a way into Fun mode that runs the
 * cheat.
 */
export function CheatRefusal() {
  const { isFunMode, setIsFunMode } = useFunMode()
  const { refused, refusedCheat, refusals } = useCheatState()
  const runCheat = useRef<() => void>()
  const { title, text } = refusalOf(refusedCheat)

  // Runs once the page has changed over, since some cheats pick up the text that is on it.
  useEffect(() => {
    if (!isFunMode) return
    runCheat.current?.()
    runCheat.current = undefined
  }, [isFunMode])

  const goFun = () => {
    runCheat.current = refusedCheat ? () => activateCheat(refusedCheat) : activateRandomCheat
    updateCheatState(clearRefusal)
    setIsFunMode(true)
  }

  // The live region is always mounted, so screen readers hear the first popup too.
  return (
    <div className={styles.region} role="status">
      {refused && (
        <Popup
          key={refusals}
          typed={refusedCheat ? cheats[refusedCheat].code : ARROW_CODES[0]}
          title={title}
          reply={text}
          onGoFun={goFun}
        />
      )}
    </div>
  )
}
