import { TapeEntry } from '../../engine/tape'
import { FrameView } from '../../engine/vm'
import { RunStatus } from '../../quantum-script.types'
import styles from './ScopesPanel.module.scss'

interface ScopesPanelProps {
  status: RunStatus
  /** Top frames, top-first (never the full million-deep stack). */
  frames: FrameView[]
  /** Call trail, top-first. */
  trail: string[]
  depth: number
  tape: TapeEntry[]
  tapeSize: number
}

/** "main → q → y" with the middle elided when the stack is deeper than the trail we fetched. */
function trailText(trail: string[], depth: number): string {
  if (trail.length === 0) return '—'
  const rootFirst = [...trail].reverse()
  const hidden = depth - trail.length
  if (hidden <= 0) return rootFirst.join(' → ')
  return `main → … (+${hidden.toLocaleString('en-US')} more) → ${rootFirst.join(' → ')}`
}

const shortValue = (value: bigint): string => {
  const text = value.toString()
  return text.length > 24 ? `${text.slice(0, 12)}…${text.slice(-9)} (${text.length} digits)` : text
}

export function ScopesPanel({ status, frames, trail, depth, tape, tapeSize }: ScopesPanelProps) {
  const idle = status === RunStatus.idle
  const top = frames[0]
  return (
    <section className={styles.panel} aria-label="Scopes">
      <h2 className={styles.heading}>scopes</h2>
      {idle || top === undefined ? (
        <p className={styles.empty}>Run or step to see the live stack and variables.</p>
      ) : (
        <>
          <p className={styles.trail}>{trailText(trail, depth)}</p>
          <table className={styles.table}>
            <caption className={styles.tableCaption}>
              {top.functionName} — top frame variables
            </caption>
            <tbody>
              {top.variables.map(({ name, value }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{shortValue(value)}</td>
                </tr>
              ))}
              {top.variables.length === 0 && (
                <tr>
                  <td className={styles.none} colSpan={2}>
                    no variables in this frame
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {tapeSize > 0 && (
            <div className={styles.tape}>
              <h3 className={styles.subheading}>tape</h3>
              <ul className={styles.cells}>
                {tape.map(({ index, value }) => (
                  <li key={index.toString()}>
                    <span className={styles.cellIndex}>_{index.toString()}</span>
                    <span className={styles.cellValue}>{shortValue(value)}</span>
                  </li>
                ))}
              </ul>
              {tapeSize > tape.length && (
                <p className={styles.more}>
                  +{(tapeSize - tape.length).toLocaleString('en-US')} more cells
                </p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}
