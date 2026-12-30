import { TERMINAL_PROMPT } from '../../data/terminal-prompt'
import styles from './ShellError.module.scss'

interface ShellErrorProps {
  command: string
  error: string
}

/** A command that failed, as the terminal would show it. For pages that are an error themselves. */
export function ShellError({ command, error }: ShellErrorProps) {
  return (
    <div>
      <p className={styles.command}>
        <span className={styles.prompt}>{TERMINAL_PROMPT}</span> {command}
      </p>
      <p className={styles.error}>{error}</p>
    </div>
  )
}
