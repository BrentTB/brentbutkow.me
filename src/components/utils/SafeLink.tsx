import { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface SafeLinkProps {
  id?: string
  className?: string
  target?: string
  rel?: string
  href?: string
  internal?: boolean
  /** Download the target (with this filename) instead of navigating — same-origin files only. */
  download?: string
  onClick?: () => void
  children?: ReactNode
}

export const SafeLink = ({
  id,
  className,
  target,
  rel,
  href,
  internal,
  download,
  onClick,
  children,
}: SafeLinkProps) => {
  if (internal) {
    return (
      <Link id={id} to={href || ''} className={className} onClick={onClick}>
        {children}
      </Link>
    )
  }
  return (
    <a
      id={id}
      className={className}
      href={href}
      download={download}
      onClick={onClick}
      // A download shouldn't also spawn a blank tab; navigation links keep the new-tab default.
      target={target || (download ? undefined : '_blank')}
      rel={rel || 'noopener noreferrer'}
    >
      {children}
    </a>
  )
}
