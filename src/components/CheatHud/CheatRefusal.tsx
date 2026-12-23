import { CSSProperties, useEffect, useRef, useState } from 'react'
import { ARROW_CODES, cheats, CHEATS_REFUSED } from '../../cheats/cheat-codes'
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

/** How far the popup counts, a second at a time, before it goes. */
export const REFUSAL_SECONDS = 5
export const SECOND_MS = 1000

type PopupProps = {
  typed: string
  onGoFun: () => void
}

/** Counts itself out, and holds the count while the pointer or keyboard focus is on it. */
function Popup({ typed, onGoFun }: PopupProps) {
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
      {/* Hidden from screen readers, which would read out every second. */}
      <div className={styles.titleBar} aria-hidden="true">
        <span>cheats</span>
        <span>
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
        <p className={styles.reply}>{CHEATS_REFUSED}</p>
        <button type="button" className={styles.switch} onClick={onGoFun}>
          <span aria-hidden="true">&gt; </span>
          <span className={styles.switchLabel}>Switch to Fun mode</span>
        </button>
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
          onGoFun={goFun}
        />
      )}
    </div>
  )
}
