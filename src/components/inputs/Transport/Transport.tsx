import styles from './Transport.module.scss'

export type TransportSpeed = { label: string; rate: number }

type TransportProps = {
  isPaused: boolean
  speed: number
  speeds: readonly TransportSpeed[]
  onTogglePause(): void
  onSpeed(rate: number): void
  onStep(): void
  /** Accessible name for the step button, so it can say what one step is ("one frame", "one move"). */
  stepLabel: string
  /** Turns off play and step together, e.g. when there is nothing left to run. */
  isFinished?: boolean
}

/** Play, step and speed as one instrument: a single hairline shell with dividers between the parts. */
export function Transport({
  isPaused,
  speed,
  speeds,
  onTogglePause,
  onSpeed,
  onStep,
  stepLabel,
  isFinished = false,
}: TransportProps) {
  return (
    <div className={styles.transport}>
      <button
        type="button"
        className={styles.play}
        aria-label={isPaused ? 'Play' : 'Pause'}
        onClick={onTogglePause}
        disabled={isFinished}
      >
        {isPaused ? <PlayIcon /> : <PauseIcon />}
      </button>

      <button
        type="button"
        className={styles.step}
        onClick={onStep}
        disabled={!isPaused || isFinished}
        aria-label={stepLabel}
      >
        <StepIcon />
      </button>

      <div className={styles.speeds} role="group" aria-label="Speed">
        {speeds.map(({ label, rate }) => (
          <button
            key={label}
            type="button"
            className={styles.speed}
            aria-pressed={speed === rate}
            onClick={() => onSpeed(rate)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
      <path d="M3 1.5 10 6 3 10.5Z" fill="currentColor" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
      <rect x="3" y="1.5" width="2.5" height="9" fill="currentColor" />
      <rect x="6.5" y="1.5" width="2.5" height="9" fill="currentColor" />
    </svg>
  )
}

function StepIcon() {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
      <path d="M2 1.5 8 6 2 10.5Z" fill="currentColor" />
      <rect x="9" y="1.5" width="1.6" height="9" fill="currentColor" />
    </svg>
  )
}
