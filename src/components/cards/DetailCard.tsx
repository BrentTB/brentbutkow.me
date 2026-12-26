import { CSSProperties, useRef, useState, ReactNode } from 'react'
import styles from './DetailCard.module.scss'
import { SafeLink } from '../utils/SafeLink'
import { getLinkArrow } from '../utils/link-arrow'
import { useFunMode } from '../../contexts/useFunMode'
import { useSeenOnce } from '../utils/useSeenOnce'
import { lootTierFor, lootTierLabel } from './loot-tiers'
import { FunNote } from './FunNote'
import type { Award } from '../../data/data.types'
import { TrophyIcon } from '../icons/TrophyIcon'

type DetailCardProps = {
  /** Anchor for links straight to this row. */
  id?: string
  title: string
  subtitle: string
  subtitleLink?: string
  period: string
  descriptions: string[]
  /** A Fun-mode aside shown under the real copy. */
  funNote?: string
  /** Skills (plain strings) drop in as loot in Fun mode; awards unlock as their medal. */
  pills?: (string | Award)[]
  /** How many pills to show before collapsing; if undefined, all pills are shown. */
  pillsLimit?: number
  className?: string
  /** Renders as a sub-item (no top divider, tighter spacing) — used for nested projects. */
  nested?: boolean
  children?: ReactNode
}

export function DetailCard({
  id,
  title,
  subtitle,
  subtitleLink,
  period,
  descriptions,
  funNote,
  pills,
  pillsLimit,
  className = '',
  nested = false,
  children,
}: DetailCardProps) {
  const [expanded, setExpanded] = useState(false)
  const { isFunMode } = useFunMode()
  // In Fun mode the pills wait hidden, then drop in (as loot or unlocks) once the row scrolls into view.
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

  const funPill = (pill: string | Award): { className: string; title?: string } | null => {
    if (!isFunMode) return null
    if (typeof pill !== 'string')
      return { className: `${styles.achievement} ${styles[pill.medal]}` }
    const tier = lootTierFor(pill)
    return { className: styles[tier], title: lootTierLabel(tier) }
  }

  const cardClass = [styles.card, nested ? styles.nested : '', className].filter(Boolean).join(' ')

  return (
    <article id={id} className={cardClass}>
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

        <FunNote note={funNote} />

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
              const label = typeof pill === 'string' ? pill : pill.label
              const fun = funPill(pill)
              return (
                <li
                  key={label}
                  className={fun ? `${styles.pill} ${fun.className}` : styles.pill}
                  title={fun?.title}
                  style={fun ? ({ '--drop': dropOrder(index) } as CSSProperties) : undefined}
                >
                  {fun && typeof pill !== 'string' && <TrophyIcon className={styles.trophy} />}
                  {label}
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
