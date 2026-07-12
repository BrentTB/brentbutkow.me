import { useState } from 'react'
import { ARENA_RULES } from '../../data'
import { runBatch, type BatchEntry } from '../../engine/match'
import { makeReplayKey, normalizeSeed } from '../../engine/replay/replay-key'
import { getHouseBot } from '../../bots/house'
import styles from './BatchPanel.module.scss'

export const BATCH_SIZE = 25

type BatchPanelProps = {
  botAId: string
  botBId: string
  botNames: [string, string]
  onLoadSeed: (seed: number) => void
}

export function BatchPanel({ botAId, botBId, botNames, onLoadSeed }: BatchPanelProps) {
  const [entries, setEntries] = useState<BatchEntry[] | null>(null)
  const [running, setRunning] = useState(false)

  const run = () => {
    const botA = getHouseBot(botAId)
    const botB = getHouseBot(botBId)
    if (!botA || !botB || running) return
    setRunning(true)
    // Let the button repaint before the synchronous sim sweep.
    setTimeout(() => {
      const base = normalizeSeed(Math.random() * 2 ** 32)
      const keys = Array.from({ length: BATCH_SIZE }, (_, i) =>
        makeReplayKey(base + i, botA.id, botB.id)
      )
      setEntries(runBatch(keys, [botA, botB]))
      setRunning(false)
    }, 0)
  }

  const tally = entries
    ? {
        a: entries.filter((e) => e.winnerId === 0).length,
        b: entries.filter((e) => e.winnerId === 1).length,
        none: entries.filter((e) => e.winnerId === null).length,
      }
    : null

  return (
    <div className={styles.batch}>
      <div className={styles.header}>
        <h3 className={styles.heading}>Batch</h3>
        <button type="button" className={styles.runButton} onClick={run} disabled={running}>
          {running ? 'Running…' : `Run ${BATCH_SIZE} seeds`}
        </button>
      </div>
      {tally && entries && (
        <>
          <p className={styles.tally}>
            <span className={styles.botA}>{botNames[0]}</span> {tally.a} —{' '}
            <span className={styles.botB}>{botNames[1]}</span> {tally.b}
            {tally.none > 0 && <span className={styles.muted}> · {tally.none} drawn</span>}
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Seed</th>
                  <th scope="col">Winner</th>
                  <th scope="col">Time</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.key.seed}>
                    <td>
                      <button
                        type="button"
                        className={styles.seedButton}
                        onClick={() => onLoadSeed(entry.key.seed)}
                        aria-label={`Load the match for seed ${entry.key.seed}`}
                      >
                        {entry.key.seed}
                      </button>
                    </td>
                    <td
                      className={
                        entry.winnerId === 0
                          ? styles.botA
                          : entry.winnerId === 1
                            ? styles.botB
                            : styles.muted
                      }
                    >
                      {entry.winnerId !== null ? botNames[entry.winnerId] : 'draw'}
                    </td>
                    <td className={styles.time}>
                      {(entry.ticks / ARENA_RULES.tickRate).toFixed(1)}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {!entries && !running && (
        <p className={styles.empty}>
          Same bots, {BATCH_SIZE} seeds: see who is actually better. Click a seed to watch that
          match.
        </p>
      )}
    </div>
  )
}
