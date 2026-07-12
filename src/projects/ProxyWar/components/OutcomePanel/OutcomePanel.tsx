import { ARENA_RULES } from '../../data'
import type { RecordedMatch } from '../../engine/replay/recording'
import { MatchOutcome } from '../../engine/types'
import styles from './OutcomePanel.module.scss'

type OutcomePanelProps = {
  match: RecordedMatch
  botNames: [string, string]
}

function verdict(match: RecordedMatch, botNames: [string, string]): string {
  const seconds = ((match.states.length - 1) / ARENA_RULES.tickRate).toFixed(1)
  const winner = match.winnerId !== null ? botNames[match.winnerId] : null
  switch (match.outcome) {
    case MatchOutcome.destruction:
      return `${winner} wins by destruction at ${seconds}s.`
    case MatchOutcome.timeout:
      return `${winner} wins on energy at the bell.`
    case MatchOutcome.doubleKo:
      return `Double K.O. at ${seconds}s. Nobody wins.`
    case MatchOutcome.draw:
      return 'Draw. Both walk away.'
  }
}

export function OutcomePanel({ match, botNames }: OutcomePanelProps) {
  const finalState = match.states[match.states.length - 1]
  return (
    <div className={styles.outcome}>
      <h3 className={styles.heading}>Result</h3>
      <p className={styles.verdict}>{verdict(match, botNames)}</p>
      <dl className={styles.energies}>
        {finalState.bots.map((bot) => (
          <div key={bot.id} className={styles.energyRow}>
            <dt className={bot.id === 0 ? styles.botA : styles.botB}>{botNames[bot.id]}</dt>
            <dd>{bot.alive ? `${Math.max(0, bot.energy).toFixed(1)} energy` : 'destroyed'}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
