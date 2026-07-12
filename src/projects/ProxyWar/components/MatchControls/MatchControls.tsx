import { ARENA_RULES } from '../../data'
import { PLAYBACK_SPEEDS, type ArenaMatchPlayback } from '../../useArenaMatch'
import styles from './MatchControls.module.scss'

type MatchControlsProps = {
  playback: ArenaMatchPlayback
  lastIndex: number
}

function formatClock(index: number): string {
  return `${(index / ARENA_RULES.tickRate).toFixed(1)}s`
}

export function MatchControls({ playback, lastIndex }: MatchControlsProps) {
  const { index, playing, speed, togglePlay, setSpeed, scrubTo, replay } = playback
  return (
    <div className={styles.transport}>
      <div className={styles.buttons}>
        <button
          type="button"
          className={styles.playButton}
          onClick={togglePlay}
          aria-label={playing ? 'Pause replay' : 'Play replay'}
        >
          {playing ? '⏸' : '▶'}
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={replay}
          aria-label="Restart replay from the beginning"
        >
          ↺
        </button>
        <div className={styles.speeds} role="group" aria-label="Playback speed">
          {PLAYBACK_SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              className={styles.speedButton}
              aria-pressed={speed === s}
              onClick={() => setSpeed(s)}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>
      <input
        type="range"
        className={styles.scrub}
        min={0}
        max={lastIndex}
        step={1}
        value={index}
        onChange={(e) => scrubTo(Number(e.target.value))}
        aria-label="Scrub replay position"
      />
      <span className={styles.readout}>
        t {String(index).padStart(4, '0')}/{String(lastIndex).padStart(4, '0')} ·{' '}
        {formatClock(index)}
      </span>
    </div>
  )
}
