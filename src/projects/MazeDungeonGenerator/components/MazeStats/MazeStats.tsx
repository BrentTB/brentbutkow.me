import { RunPhase } from '../../maze-dungeon.types'
import { MazeRun } from '../../engine/maze/maze-run'
import { copy } from '../../data'
import styles from './MazeStats.module.scss'

type MazeStatsProps = {
  run: MazeRun
  /** Where this maze finished in a race, counting from 0; left out outside a race or while it runs. */
  place?: number
}

/** One line under a maze: what it is doing, how many steps the build took, and how long the path is. */
export function MazeStats({ run, place }: MazeStatsProps) {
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
