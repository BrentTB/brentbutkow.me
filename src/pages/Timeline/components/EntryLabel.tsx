import { SafeLink } from '../../../components/utils/SafeLink'
import { FunNote } from '../../../components/cards/FunNote'
import { EntryKind, type MomentEntry, type SpanEntry } from '../timeline.types'
import { LABEL_ATTRIBUTE } from '../useLabelHeights'
import styles from './EntryLabel.module.scss'

type EntryLabelProps = {
  entry: SpanEntry | MomentEntry
  /** There is empty timeline around it, so the longer details fit. */
  roomy?: boolean
  onOpen: () => void
}

/** An entry's words, linking to its full write-up on its own page. */
export function EntryLabel({ entry, roomy = false, onOpen }: EntryLabelProps) {
  const isMoment = entry.kind === EntryKind.achievement
  const isProject = !isMoment && entry.partOf !== undefined
  return (
    <div
      className={`${styles.label} ${isProject ? styles.project : ''}`}
      {...{ [LABEL_ATTRIBUTE]: entry.id }}
    >
      <SafeLink internal href={entry.href} className={styles.link} onClick={onOpen}>
        <span className={styles.title}>{entry.title}</span>
        {isMoment ? (
          <span className={styles.detail}>
            <span className={styles.year}>{entry.year} </span>
            {entry.description}
          </span>
        ) : (
          <>
            <span className={styles.place}>{entry.place}</span>
            <span className={styles.period}>{entry.period}</span>
          </>
        )}
      </SafeLink>
      {!isMoment && roomy && (
        <>
          <p className={styles.description}>{entry.description}</p>
          <FunNote note={entry.funNote} />
        </>
      )}
    </div>
  )
}
