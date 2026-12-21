import { CSSProperties, useRef, useState, ReactNode } from 'react'
import styles from './DetailCard.module.scss'
import { SafeLink } from '../utils/SafeLink'
import { getLinkArrow } from '../utils/link-arrow'
import { useFunMode } from '../../contexts/useFunMode'
import { useSeenOnce } from '../utils/useSeenOnce'
import { lootTierFor, lootTierLabel } from './loot-tiers'

type DetailCardProps = {
  title: string
  subtitle: string
  subtitleLink?: string
  period: string
  descriptions: string[]
  pills?: string[]
  /** How many pills to show before collapsing; if undefined, all pills are shown. */
  pillsLimit?: number
  className?: string
  /** Renders as a sub-item (no top divider, tighter spacing) — used for nested projects. */
  nested?: boolean
  children?: ReactNode
}

export function DetailCard({
  title,
  subtitle,
  subtitleLink,
  period,
  descriptions,
  pills,
  pillsLimit,
  className = '',
  nested = false,
  children,
}: DetailCardProps) {
  const [expanded, setExpanded] = useState(false)
  const { isFunMode } = useFunMode()
  // In Fun mode the pills wait off-screen, then drop in like loot once the row scrolls into view.
  const pillsRef = useRef<HTMLUListElement | null>(null)
  const dropped = useSeenOnce(pillsRef, isFunMode)

  const isCollapsible = !!pills && pillsLimit !== undefined && pills.length > pillsLimit + 1
  const visiblePills =
    pills && isCollapsible && !expanded ? pills.slice(0, pillsLimit) : (pills ?? [])

  const toggle = () => setExpanded((prev) => !prev)

  // Pills revealed by "+N" start their own drop sequence instead of queueing behind the ones
  // already on screen.
  const dropOrder = (index: number) =>
    expanded && pillsLimit !== undefined && index >= pillsLimit ? index - pillsLimit : index

  const cardClass = [styles.card, nested ? styles.nested : '', className].filter(Boolean).join(' ')

  return (
    <article className={cardClass}>
      <span className={styles.period}>{period}</span>
      <div className={styles.body}>
        <header className={styles.header}>
          <h3 className={styles.title}>{title}</h3>
          {subtitle && (
            <p className={styles.subtitle}>
              {subtitleLink ? (
                <SafeLink href={subtitleLink}>
                  {subtitle}
                  <span className={styles.subtitleArrow} aria-hidden="true">
                    {getLinkArrow(false)}
                  </span>
                </SafeLink>
              ) : (
                subtitle
              )}
            </p>
          )}
        </header>

        {descriptions &&
          descriptions.map((description, index) => (
            <p key={`${title}-description-${index}`} className={styles.description}>
              {description}
            </p>
          ))}

        {pills && pills.length > 0 && (
          <ul
            ref={pillsRef}
            className={
              isFunMode
                ? `${styles.pills} ${dropped ? styles.lootDrop : styles.lootWaiting}`
                : styles.pills
            }
          >
            {visiblePills.map((pill, index) => {
              const tier = isFunMode ? lootTierFor(pill) : null
              return (
                <li
                  key={pill}
                  className={tier ? `${styles.pill} ${styles[tier]}` : styles.pill}
                  title={tier ? lootTierLabel(tier) : undefined}
                  style={tier ? ({ '--drop': dropOrder(index) } as CSSProperties) : undefined}
                >
                  {pill}
                </li>
              )
            })}
            {isCollapsible && (
              <li>
                <button
                  type="button"
                  className={styles.pillToggle}
                  aria-expanded={expanded}
                  onClick={toggle}
                >
                  {expanded ? 'Show less' : `+${pills.length - (pillsLimit ?? 0)}`}
                </button>
              </li>
            )}
          </ul>
        )}
        {children}
      </div>
    </article>
  )
}
