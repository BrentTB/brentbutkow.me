import { Select } from '../../../components/inputs/Select'
import { kindLabels, timelineCopy } from '../data'
import { EntryKind } from '../timeline.types'
import styles from './TimelineFilters.module.scss'

type TimelineFiltersProps = {
  kinds: ReadonlySet<EntryKind>
  onToggleKind: (kind: EntryKind) => void
  /** Every year on offer, oldest first. */
  years: number[]
  from: number
  to: number
  onFromChange: (year: number) => void
  onToChange: (year: number) => void
  isFiltered: boolean
  onReset: () => void
}

/** Doubles as the key: each toggle carries the mark its entries are drawn with. */
export function TimelineFilters({
  kinds,
  onToggleKind,
  years,
  from,
  to,
  onFromChange,
  onToChange,
  isFiltered,
  onReset,
}: TimelineFiltersProps) {
  const yearOptions = (isDisabled: (year: number) => boolean) =>
    [...years]
      .reverse()
      .map((year) => ({ value: String(year), label: String(year), disabled: isDisabled(year) }))

  return (
    <div className={styles.filters}>
      <div className={styles.kinds} role="group" aria-label="Show on the timeline">
        {Object.values(EntryKind).map((kind) => (
          <button
            key={kind}
            type="button"
            className={`${styles.kind} ${styles[kind]}`}
            aria-pressed={kinds.has(kind)}
            onClick={() => onToggleKind(kind)}
          >
            <KindMark kind={kind} />
            {kindLabels[kind]}
          </button>
        ))}
      </div>
      <div className={styles.years} role="group" aria-label="Years shown">
        <Select
          ariaLabel="From year"
          value={String(from)}
          options={yearOptions((year) => year > to)}
          onChange={(value) => onFromChange(Number(value))}
        />
        <span>to</span>
        <Select
          ariaLabel="To year"
          value={String(to)}
          options={yearOptions((year) => year < from)}
          onChange={(value) => onToChange(Number(value))}
        />
      </div>
      {isFiltered && (
        <button type="button" className={styles.reset} onClick={onReset}>
          {timelineCopy.showAll}
        </button>
      )}
    </div>
  )
}

function KindMark({ kind }: { kind: EntryKind }) {
  return (
    <svg className={styles.mark} width="12" height="18" viewBox="0 0 12 18" aria-hidden="true">
      {kind === EntryKind.achievement ? (
        <path d="M0 9 H12" />
      ) : (
        <path d="M1 1 Q5 1 5 5 C5 8 6 9 11 9 C6 9 5 10 5 13 Q5 17 1 17" />
      )}
    </svg>
  )
}
