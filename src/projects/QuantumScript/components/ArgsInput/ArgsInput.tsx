import { useId } from 'react'
import styles from './ArgsInput.module.scss'

interface ArgsInputProps {
  value: string
  onChange: (value: string) => void
  /** Parse error for the current text, if any. */
  error: string | null
}

export function ArgsInput({ value, onChange, error }: ArgsInputProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={styles.args}>
      <label className={styles.label} htmlFor={id}>
        args
      </label>
      <input
        id={id}
        className={error ? `${styles.input} ${styles.invalid}` : styles.input}
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. 12 18"
        spellCheck={false}
        autoComplete="off"
        aria-invalid={error !== null}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
