import { useMemo, useState } from 'react'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { useFunMode } from '../../contexts/useFunMode'
import { achievements } from '../Achievements/data'
import { education } from '../Education/data'
import { experience } from '../Experience/data'
import { Timeline } from './components/Timeline'
import { TimelineFilters } from './components/TimelineFilters'
import { timelineCopy } from './data'
import { toMomentEntries, toSpanEntries } from './engine/entries'
import { viewOfYears, yearsCovered } from './engine/layout'
import { EntryKind } from './timeline.types'
import styles from './TimelinePage.module.scss'
import { useCurrentMonth } from './useCurrentMonth'

const ALL_KINDS: ReadonlySet<EntryKind> = new Set(Object.values(EntryKind))
const allSpans = toSpanEntries(experience, education)

export function TimelinePage() {
  const { isFunMode } = useFunMode()
  const now = useCurrentMonth()
  const [kinds, setKinds] = useState(ALL_KINDS)
  // Null follows the data: the earliest year, and whatever year it is now.
  const [chosenFrom, setChosenFrom] = useState<number | null>(null)
  const [chosenTo, setChosenTo] = useState<number | null>(null)

  const allMoments = useMemo(() => toMomentEntries(achievements, isFunMode), [isFunMode])
  const years = yearsCovered(allSpans, allMoments, now)
  const from = chosenFrom ?? years[0]
  const to = chosenTo ?? years[years.length - 1]

  const toggleKind = (kind: EntryKind) =>
    setKinds((current) => {
      const next = new Set(current)
      if (!next.delete(kind)) next.add(kind)
      return next
    })
  const reset = () => {
    setKinds(ALL_KINDS)
    setChosenFrom(null)
    setChosenTo(null)
  }

  return (
    <PageLayout>
      <PageHeader title={timelineCopy.title}>{timelineCopy.intro}</PageHeader>
      <TimelineFilters
        kinds={kinds}
        onToggleKind={toggleKind}
        years={years}
        from={from}
        to={to}
        onFromChange={setChosenFrom}
        onToChange={setChosenTo}
        isFiltered={
          kinds.size < ALL_KINDS.size || from !== years[0] || to !== years[years.length - 1]
        }
        onReset={reset}
      />
      {kinds.size === 0 ? (
        <p className={styles.empty}>{timelineCopy.empty}</p>
      ) : (
        <Timeline
          spans={allSpans.filter(({ kind }) => kinds.has(kind))}
          moments={kinds.has(EntryKind.achievement) ? allMoments : []}
          view={viewOfYears(from, to, now)}
          now={now}
        />
      )}
    </PageLayout>
  )
}
