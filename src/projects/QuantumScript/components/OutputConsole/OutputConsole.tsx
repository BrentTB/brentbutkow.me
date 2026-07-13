import { useEffect, useRef, useState } from 'react'
import { QtsError, formatQtsError } from '../../engine/errors'
import { SourceSpan } from '../../engine/source'
import { RunStatus } from '../../quantum-script.types'
import styles from './OutputConsole.module.scss'

interface OutputConsoleProps {
  status: RunStatus
  output: string
  /** Chars dropped from the front of the ring — shown as a truncation notice. */
  outputDropped: number
  /** Compile error while typing, or the runtime error that stopped the run. */
  error: QtsError | null
  exitCode: bigint | null
  instructionCount: number
  /** Jump the editor to an error's source location. */
  onLocate: (span: SourceSpan) => void
}

const LIVE_REGION_THROTTLE_MS = 1000

export function OutputConsole({
  status,
  output,
  outputDropped,
  error,
  exitCode,
  instructionCount,
  onLocate,
}: OutputConsoleProps) {
  const scrollRef = useRef<HTMLPreElement>(null)

  // Output follows the tail (there is no user scroll-lock: the run is replayable at any speed).
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [output])

  // Screen readers get a summary at most once a second, not a per-frame firehose.
  const [announcement, setAnnouncement] = useState('')
  const lastAnnouncedRef = useRef(0)
  const pendingRef = useRef<number | null>(null)
  useEffect(() => {
    const summary =
      status === RunStatus.error && error
        ? `Program failed: ${formatQtsError(error)}`
        : status === RunStatus.halted
          ? `Program finished with exit code ${exitCode ?? 0n}. Output: ${output.slice(-120) || 'none'}`
          : status === RunStatus.running
            ? `Running, ${output.length} characters of output`
            : ''
    const now = Date.now()
    const wait = Math.max(0, LIVE_REGION_THROTTLE_MS - (now - lastAnnouncedRef.current))
    if (pendingRef.current !== null) window.clearTimeout(pendingRef.current)
    pendingRef.current = window.setTimeout(() => {
      lastAnnouncedRef.current = Date.now()
      setAnnouncement(summary)
    }, wait)
    return () => {
      if (pendingRef.current !== null) window.clearTimeout(pendingRef.current)
    }
  }, [status, output, error, exitCode])

  return (
    <section className={styles.console} aria-label="Program output">
      <h2 className={styles.heading}>output</h2>
      {outputDropped > 0 && (
        <p className={styles.truncated}>
          … {outputDropped.toLocaleString('en-US')} earlier characters trimmed
        </p>
      )}
      <pre ref={scrollRef} className={styles.stream}>
        {output || (status === RunStatus.idle ? ' ' : '')}
        {status === RunStatus.halted && (
          <span className={styles.exit}>
            {output.endsWith('\n') || output === '' ? '' : '\n'}
            [exit {String(exitCode ?? 0n)} — {instructionCount.toLocaleString('en-US')}{' '}
            instructions]
          </span>
        )}
      </pre>
      {error && (
        <div className={styles.error}>
          <span className={styles.errorKind}>{error.kind}</span>
          <span className={styles.errorMessage}>
            {error.message}
            {error.functionName ? ` (in ${error.functionName})` : ''}
          </span>
          <button type="button" className={styles.locate} onClick={() => onLocate(error.span)}>
            line {error.span.line + 1}, col {error.span.colStart + 1}
          </button>
        </div>
      )}
      <p className={styles.live} role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
