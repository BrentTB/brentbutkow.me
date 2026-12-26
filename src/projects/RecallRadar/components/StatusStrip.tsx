import { formatNumber } from '../chart-format'
import styles from './StatusStrip.module.scss'

type StatusStripProps = {
  total: number
  topCategoryLabel?: string
  topCategoryPct?: number
  // The region with the most recalls in scope — a US state ("CA") or, for EU, a country
  // ("Germany"). Already resolved to its display string by the caller.
  topRegion?: string
  freshness?: { label: string; stale: boolean } | null
}

// The dashboard's headline: the running recall count, then the facts that qualify it (leading cause and
// its share, the region with the most recalls, sync freshness).
export function StatusStrip({
  total,
  topCategoryLabel,
  topCategoryPct,
  topRegion,
  freshness,
}: StatusStripProps) {
  return (
    <div className={styles.strip}>
      <p className={styles.lead}>
        <span className={styles.count}>{formatNumber(total)}</span> recalls tracked
      </p>
      <dl className={styles.facts}>
        {topCategoryLabel && topCategoryPct !== undefined && (
          <div className={styles.fact}>
            <dt>Top cause</dt>
            <dd>
              {topCategoryLabel}, {topCategoryPct}%
            </dd>
          </div>
        )}
        {topRegion && (
          <div className={styles.fact}>
            <dt>Most recalls</dt>
            <dd>{topRegion}</dd>
          </div>
        )}
        {freshness && (
          <div className={`${styles.fact} ${freshness.stale ? styles.stale : ''}`}>
            <dt>Data</dt>
            <dd>{freshness.label}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}
