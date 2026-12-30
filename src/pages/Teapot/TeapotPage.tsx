import { CSSProperties, useState } from 'react'
import { BackHome } from '../../components/BackHome/BackHome'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { ShellError } from '../../components/ShellError/ShellError'
import { SafeLink } from '../../components/utils/SafeLink'
import { EMPTY_MUG, FULL_MUG, REPLIES, RFC_URL, STEAM, TEAPOT, TEAPOT_ERROR } from './data'
import styles from './TeapotPage.module.scss'

export function TeapotPage() {
  const [asked, setAsked] = useState(0)
  const reply = asked % REPLIES.length
  const gaveIn = reply === REPLIES.length - 1
  const answer = gaveIn ? styles.pour : styles.refuse
  const movement = asked > 0 ? answer : undefined

  return (
    <PageLayout>
      <PageHeader title="I'm a teapot" />
      <ShellError command="brew coffee" error={TEAPOT_ERROR} />
      <div>
        <div className={styles.table}>
          <div className={styles.pot} role="img" aria-label="A steaming teapot">
            <div className={styles.steam}>
              {STEAM.map((puff, index) => (
                <pre key={index} className={styles.puff} style={{ '--i': index } as CSSProperties}>
                  {puff}
                </pre>
              ))}
            </div>
            {/* A new key each time replays the movement. */}
            <pre key={asked} className={[styles.art, movement].filter(Boolean).join(' ')}>
              {TEAPOT}
            </pre>
          </div>
          <button
            type="button"
            className={styles.mug}
            onClick={() => setAsked((count) => count + 1)}
          >
            <span className={styles.mugArt} aria-hidden="true">
              {gaveIn ? FULL_MUG : EMPTY_MUG}
            </span>
            Ask for coffee again
          </button>
        </div>
        <p className={styles.reply} aria-live="polite">
          {REPLIES[reply]}
        </p>
      </div>
      <p className={styles.note}>
        This is a real HTTP error code that started as an April Fools' joke in 1998. If you have
        some time,{' '}
        <SafeLink href={RFC_URL} className={styles.link}>
          the spec
        </SafeLink>{' '}
        is worth a read.
      </p>
      <div>
        <BackHome />
      </div>
    </PageLayout>
  )
}
