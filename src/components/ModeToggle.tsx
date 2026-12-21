import { useRef } from 'react'
import { playToggleBurst } from './effects/toggle-burst'
import styles from './ModeToggle.module.scss'

type ModeToggleProps = {
  isEnabled: boolean
  onToggle: (value: boolean) => void
  label1: string
  label2: string
  className?: string
}

export function ModeToggle({ isEnabled, onToggle, label1, label2, className }: ModeToggleProps) {
  const trackRef = useRef<HTMLSpanElement | null>(null)

  // Every change of mode plays the glyph burst from the switch, whichever control made it.
  const setMode = (value: boolean) => {
    if (value !== isEnabled && trackRef.current) playToggleBurst(trackRef.current, value)
    onToggle(value)
  }

  return (
    <li className={`${styles.modeControl} ${className || ''}`}>
      <button
        className={styles.modeToggle}
        onClick={() => setMode(false)}
        aria-label={`Switch to ${label1} mode`}
      >
        <p className={`${styles.modeLabel} ${!isEnabled ? styles.activeText : ''}`}>{label1}</p>
      </button>
      <button
        className={styles.modeToggle}
        onClick={() => setMode(!isEnabled)}
        aria-label={`Switch to ${isEnabled ? label1 : label2} mode`}
        role="switch"
        aria-checked={isEnabled}
      >
        <span ref={trackRef} className={styles.toggleTrack}>
          <span className={styles.toggleThumb} />
        </span>
      </button>
      <button
        className={styles.modeToggle}
        onClick={() => setMode(true)}
        aria-label={`Switch to ${label2} mode`}
      >
        <p className={`${styles.modeLabel} ${isEnabled ? styles.activeText : ''}`}>{label2}</p>
      </button>
    </li>
  )
}
