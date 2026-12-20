import { useRovingRadio } from '../utils/useRovingRadio'
import styles from './Pills.module.scss'

interface PillsProps<T extends string | number> {
  /** The group's accessible name. */
  label: string
  options: readonly T[]
  value: T
  labels: Record<T, string>
  onChange: (value: T) => void
  /** Options that cannot be taken right now, e.g. while a room holds the choice. */
  isDisabled?: (option: T) => boolean
  /** Says why a disabled option is out, on hover. */
  disabledTitle?: string
}

/** A small single-select group: every option visible, one tap to switch, arrow keys to move. */
export function Pills<T extends string | number>({
  label,
  options,
  value,
  labels,
  onChange,
  isDisabled,
  disabledTitle,
}: PillsProps<T>) {
  const keys = useRovingRadio(options, value, onChange, isDisabled)
  return (
    <div className={styles.pills} role="radiogroup" aria-label={label}>
      {options.map((option, index) => {
        const disabled = isDisabled?.(option) ?? false
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === value}
            disabled={disabled}
            title={disabled ? disabledTitle : undefined}
            onClick={() => option !== value && onChange(option)}
            {...keys(index)}
          >
            {labels[option]}
          </button>
        )
      })}
    </div>
  )
}
