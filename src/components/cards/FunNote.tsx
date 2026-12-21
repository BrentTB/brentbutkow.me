import { useFunMode } from '../../contexts/useFunMode'
import styles from './FunNote.module.scss'

/** A Fun-mode aside under a row's real copy, written like a code comment. Renders nothing otherwise. */
export function FunNote({ note }: { note?: string }) {
  const { isFunMode } = useFunMode()
  if (!isFunMode || !note) return null
  return (
    <p className={styles.note}>
      <span className={styles.slashes} aria-hidden="true">
        {'// '}
      </span>
      {note}
    </p>
  )
}
