import { CSSProperties, ReactNode } from 'react'
import { useFunMode } from '../../contexts/useFunMode'
import { Breadcrumb } from './Breadcrumb'
import styles from './PageHeader.module.scss'

interface PageHeaderProps {
  title: string
  /** Nearest real ancestor for detail routes whose trailing URL segments have no page of their own
   *  (passed through to the breadcrumb). */
  parentPath?: string
  /** Optional intro line under the title — the tool pages' tagline. */
  children?: ReactNode
}

export function PageHeader({ title, parentPath, children }: PageHeaderProps) {
  const { isFunMode } = useFunMode()

  return (
    <div className={styles.header}>
      <div className={styles.rail}>
        <Breadcrumb parentPath={parentPath} />
      </div>
      {isFunMode ? (
        // Fun mode types the title out behind a prompt. Each character fades in on its own delay and
        // carries the caret for its one step, so it is all CSS; the label keeps the heading one word
        // for screen readers.
        <h1 className={`${styles.title} ${styles.typed}`} aria-label={title}>
          <span className={styles.prompt} aria-hidden="true">
            $
          </span>
          {[...title].map((char, index) => (
            <span
              key={index}
              className={
                index === title.length - 1 ? `${styles.char} ${styles.lastChar}` : styles.char
              }
              style={{ '--i': index } as CSSProperties}
              aria-hidden="true"
            >
              {char}
            </span>
          ))}
        </h1>
      ) : (
        <h1 className={styles.title}>{title}</h1>
      )}
      {children && <p className={styles.subtitle}>{children}</p>}
    </div>
  )
}
