import { ReactNode } from 'react'
import { SafeLink } from '../utils/SafeLink'
import { getLinkArrow } from '../utils/link-arrow'
import styles from './ArticleOrLinkCard.module.scss'

interface ArticleOrLinkCardProps {
  /** Anchor for links straight to this row. */
  id?: string
  className?: string
  href?: string
  children?: ReactNode
  target?: string
  rel?: string
  internal?: boolean
}

export const ArticleOrLinkCard = ({
  id,
  children,
  href,
  className,
  target,
  rel,
  internal,
}: ArticleOrLinkCardProps) => {
  const isLink = !!href
  const articleOrLinkClass = className ? `${styles.card} ${className}` : styles.card

  if (isLink) {
    return (
      <SafeLink
        id={id}
        href={href}
        target={target}
        rel={rel}
        className={articleOrLinkClass}
        internal={internal}
      >
        {children}
        <span
          className={styles.linkIcon}
          data-external={internal ? undefined : true}
          aria-hidden="true"
        >
          {getLinkArrow(internal)}
        </span>
      </SafeLink>
    )
  }
  return (
    <article id={id} className={articleOrLinkClass}>
      {children}
    </article>
  )
}
