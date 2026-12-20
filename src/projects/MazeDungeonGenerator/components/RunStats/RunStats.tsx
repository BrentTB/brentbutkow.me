import { GridDimensions, RunPhase } from '../../maze-dungeon.types'
import { Run } from '../../engine/run'
import { copy } from '../../data'
import styles from './RunStats.module.scss'

type RunStatsProps = {
  run: Run<GridDimensions>
  /** Where this maze finished in a race, counting from 0; left out outside a race or while it runs. */
  place?: number
}

/** One line under a grid: what it is doing, how many steps the build took, and how long the path is. */
export function RunStats({ run, place }: RunStatsProps) {
  const { path } = run.solution
  return (
    <p className={styles.stats} data-phase={run.phase}>
      <span className={styles.phase}>{copy.stats[run.phase]}</span>
      <span>{copy.stats.steps(run.buildSteps)}</span>
      {run.phase === RunPhase.done && path.length > 0 && (
        <span>{copy.stats.path(path.length)}</span>
      )}
      {place !== undefined && <span className={styles.place}>{copy.race.finished(place)}</span>}
    </p>
  )
}
