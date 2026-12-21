import { CSSProperties, useRef, useState, ReactNode } from 'react'
import styles from './DetailCard.module.scss'
import { SafeLink } from '../utils/SafeLink'
import { getLinkArrow } from '../utils/link-arrow'
import { useFunMode } from '../../contexts/useFunMode'
import { useSeenOnce } from '../utils/useSeenOnce'
import { lootTierFor, lootTierLabel } from './loot-tiers'
import { PillKind } from './pill-kind'

type DetailCardProps = {
  title: string
  subtitle: string
  subtitleLink?: string
  period: string
  descriptions: string[]
  pills?: string[]
  /** How many pills to show before collapsing; if undefined, all pills are shown. */
  pillsLimit?: number
  /** Skills drop in as loot in Fun mode; achievements unlock with a trophy. Defaults to skills. */
  pillKind?: PillKind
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
  pillKind = PillKind.skill,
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

  const funPill = (pill: string): { className: string; title?: string } | null => {
    if (!isFunMode) return null
    if (pillKind === PillKind.achievement) return { className: styles.achievement }
    const tier = lootTierFor(pill)
    return { className: styles[tier], title: lootTierLabel(tier) }
  }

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
              const fun = funPill(pill)
              return (
                <li
                  key={pill}
                  className={fun ? `${styles.pill} ${fun.className}` : styles.pill}
                  title={fun?.title}
                  style={fun ? ({ '--drop': dropOrder(index) } as CSSProperties) : undefined}
                >
                  {fun && pillKind === PillKind.achievement && <TrophyIcon />}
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

function TrophyIcon() {
  return (
    <svg className={styles.trophy} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M4 1h8v2h2.5v1.5A3.5 3.5 0 0 1 11.6 8 4 4 0 0 1 9 10.2V12h2.5v2h-7v-2H7v-1.8A4 4 0 0 1 4.4 8 3.5 3.5 0 0 1 1.5 4.5V3H4V1Zm0 3.5H3a2 2 0 0 0 1.2 1.8A6 6 0 0 1 4 4.5Zm8 0a6 6 0 0 1-.2 1.8A2 2 0 0 0 13 4.5h-1Z"
      />
    </svg>
  )
}
