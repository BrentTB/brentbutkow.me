import { CSSProperties, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { ShellError } from '../../components/ShellError/ShellError'
import { SafeLink } from '../../components/utils/SafeLink'
import { routePaths } from '../../routes/routes.paths'
import { REPLIES, RFC_URL, STEAM, TEAPOT, TEAPOT_ERROR } from './data'
import styles from './TeapotPage.module.scss'

export function TeapotPage() {
  const [asked, setAsked] = useState(0)

  return (
    <PageLayout>
      <PageHeader title="I'm a teapot" />
      <ShellError command="brew coffee" error={TEAPOT_ERROR} />
      <div>
        <div className={styles.pot} role="img" aria-label="A steaming teapot">
          <div className={styles.steam}>
            {STEAM.map((puff, index) => (
              <pre key={index} className={styles.puff} style={{ '--i': index } as CSSProperties}>
                {puff}
              </pre>
            ))}
          </div>
          {/* A new key each time replays the wobble. */}
          <pre key={asked} className={asked > 0 ? `${styles.art} ${styles.wobble}` : styles.art}>
            {TEAPOT}
          </pre>
        </div>
        <p className={styles.reply} aria-live="polite">
          {REPLIES[asked % REPLIES.length]}
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.ask}
            onClick={() => setAsked((count) => count + 1)}
          >
            Ask for coffee again
          </button>
          <Link to={routePaths.home} className={styles.home}>
            Back to home
          </Link>
        </div>
      </div>
      <p className={styles.note}>
        This is a real error code. It started as an April Fools' joke in 1998, and{' '}
        <SafeLink href={RFC_URL} className={styles.link}>
          the spec
        </SafeLink>{' '}
        is worth a read.
      </p>
    </PageLayout>
  )
}
