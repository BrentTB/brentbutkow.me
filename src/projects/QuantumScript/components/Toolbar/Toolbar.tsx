import { ChangeEvent } from 'react'
import { RunStatus } from '../../quantum-script.types'
import { MAX_SPEED } from '../../useQuantumScript'
import styles from './Toolbar.module.scss'

interface ToolbarProps {
  status: RunStatus
  /** False while the source has a compile error or the args don't parse. */
  canRun: boolean
  speed: number
  shareCopied: boolean
  onRun: () => void
  onPause: () => void
  onStep: () => void
  onReset: () => void
  onSpeed: (instrPerSec: number) => void
  onShare: () => void
}

// Log-scale slider: 0..99 map to 1..10^6 instructions/second; the last stop is "max"
// (adaptive rAF budget).
const SLIDER_MAX = 100
const LOG_RANGE = 6

const sliderToSpeed = (v: number): number =>
  v >= SLIDER_MAX ? MAX_SPEED : Math.round(10 ** ((v / (SLIDER_MAX - 1)) * LOG_RANGE))

const speedToSlider = (speed: number): number =>
  speed === MAX_SPEED
    ? SLIDER_MAX
    : Math.round((Math.log10(Math.max(speed, 1)) / LOG_RANGE) * (SLIDER_MAX - 1))

const speedLabel = (speed: number): string => {
  if (speed === MAX_SPEED) return 'max'
  if (speed >= 1_000_000) return `${(speed / 1_000_000).toFixed(0)}M/s`
  if (speed >= 1_000) return `${(speed / 1_000).toFixed(0)}k/s`
  return `${speed}/s`
}

export function Toolbar({
  status,
  canRun,
  speed,
  shareCopied,
  onRun,
  onPause,
  onStep,
  onReset,
  onSpeed,
  onShare,
}: ToolbarProps) {
  const running = status === RunStatus.running

  const onSlider = (e: ChangeEvent<HTMLInputElement>) =>
    onSpeed(sliderToSpeed(Number(e.target.value)))

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Execution controls">
      <div className={styles.group}>
        {running ? (
          <button type="button" className={styles.primary} onClick={onPause}>
            Pause
          </button>
        ) : (
          <button type="button" className={styles.primary} onClick={onRun} disabled={!canRun}>
            {status === RunStatus.paused ? 'Resume' : 'Run'}
          </button>
        )}
        <button
          type="button"
          className={styles.button}
          onClick={onStep}
          disabled={!canRun || running}
        >
          Step
        </button>
        <button
          type="button"
          className={styles.button}
          onClick={onReset}
          disabled={status === RunStatus.idle}
        >
          Reset
        </button>
      </div>

      <label className={styles.speed}>
        <span className={styles.speedLabel}>speed</span>
        <input
          type="range"
          min={0}
          max={SLIDER_MAX}
          value={speedToSlider(speed)}
          onChange={onSlider}
          aria-label="Execution speed, from one instruction per second to maximum"
        />
        <span className={styles.speedValue}>{speedLabel(speed)}</span>
      </label>

      <button type="button" className={styles.button} onClick={onShare}>
        {shareCopied ? 'Link copied' : 'Share'}
      </button>
    </div>
  )
}
