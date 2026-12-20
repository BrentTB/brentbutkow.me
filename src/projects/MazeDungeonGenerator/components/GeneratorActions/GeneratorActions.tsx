import { Transport } from '../../../../components/inputs/Transport/Transport'
import { ShareOutcome } from '../../../../components/utils/useShareNote'
import { SPEEDS, copy } from '../../data'
import { GeneratorRun } from '../../hooks/useGeneratorRun'
import styles from './GeneratorActions.module.scss'

type GeneratorActionsProps = {
  run: GeneratorRun
  /** Names what a new one is: a new maze, a new dungeon. */
  regenerateLabel: string
  onRegenerate(): void
  shareOutcome: ShareOutcome
  onShare(): void
  /** Left out where there is nothing sensible to save (a race is four mazes). */
  onExport?: () => void
  isFullscreen: boolean
  onToggleFullscreen(): void
}

/** Everything you do to what is on screen: run it, skip it, roll a new one, keep it. */
export function GeneratorActions({
  run,
  regenerateLabel,
  onRegenerate,
  shareOutcome,
  onShare,
  onExport,
  isFullscreen,
  onToggleFullscreen,
}: GeneratorActionsProps) {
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
        {regenerateLabel}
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
