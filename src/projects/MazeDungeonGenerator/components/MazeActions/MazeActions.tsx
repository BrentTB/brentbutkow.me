import { Transport } from '../../../../components/inputs/Transport/Transport'
import { ShareOutcome } from '../../../../components/utils/useShareNote'
import { SPEEDS, copy } from '../../data'
import { GeneratorRun } from '../../hooks/useGeneratorRun'
import styles from './MazeActions.module.scss'

type MazeActionsProps = {
  run: GeneratorRun
  onRegenerate(): void
  shareOutcome: ShareOutcome
  onShare(): void
  /** Left out where there is nothing sensible to save (a race is four mazes). */
  onExport?: () => void
  isFullscreen: boolean
  onToggleFullscreen(): void
}

/** Everything you do to the maze on screen: run it, skip it, roll a new one, keep it. */
export function MazeActions({
  run,
  onRegenerate,
  shareOutcome,
  onShare,
  onExport,
  isFullscreen,
  onToggleFullscreen,
}: MazeActionsProps) {
  return (
    <div className={styles.actions}>
      <Transport
        isPaused={run.isPaused}
        speed={run.speed}
        speeds={SPEEDS}
        onTogglePause={run.togglePause}
        onSpeed={run.setSpeed}
        onStep={run.stepOnce}
        stepLabel={copy.stepLabel}
        isFinished={run.isFinished}
      />

      <button
        type="button"
        className={styles.button}
        onClick={run.finish}
        disabled={run.isFinished}
      >
        {copy.finish}
      </button>

      <button type="button" className={`${styles.button} ${styles.primary}`} onClick={onRegenerate}>
        {copy.regenerate}
      </button>

      <div className={styles.keep}>
        <button
          type="button"
          className={styles.button}
          title={copy.share.title}
          data-outcome={shareOutcome}
          onClick={onShare}
        >
          {copy.share.button}
        </button>

        {onExport && (
          <button type="button" className={styles.button} onClick={onExport}>
            {copy.export}
          </button>
        )}

        <button
          type="button"
          className={styles.button}
          aria-pressed={isFullscreen}
          onClick={onToggleFullscreen}
        >
          {isFullscreen ? copy.fullscreen.exit : copy.fullscreen.enter}
        </button>
      </div>
    </div>
  )
}
