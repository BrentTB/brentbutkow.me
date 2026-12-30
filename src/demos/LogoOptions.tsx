import { useState } from 'react'
import styles from './demos.module.scss'

const HUES = [38, 190, 320, 95, 265]

/** The five screensaver logos from the list, on the screensaver's black. */
export function LogoOptions() {
  const [hue, setHue] = useState(0)
  const colour = `hsl(${HUES[hue % HUES.length]} 85% 66%)`
  const options = [
    { name: 'A. Just ~bb, larger', mark: <span className={styles.big}>~bb</span> },
    {
      name: 'B. ~bb with the block cursor',
      mark: (
        <span className={styles.big}>
          ~bb
          <i className={styles.cursor} />
        </span>
      ),
    },
    {
      name: 'C. The oval, with BUTKOW',
      mark: (
        <span className={styles.stack}>
          <span className={styles.big}>~bb</span>
          <span className={styles.oval}>BUTKOW</span>
        </span>
      ),
    },
    {
      name: "D. The oval, with the page you're on",
      mark: (
        <span className={styles.stack}>
          <span className={styles.big}>~bb</span>
          <span className={`${styles.oval} ${styles.path}`}>~/projects</span>
        </span>
      ),
    },
    {
      name: 'E. ~bb in a terminal window',
      mark: (
        <span className={styles.window}>
          <span className={styles.dots}>
            <i />
            <i />
            <i />
          </span>
          <span className={styles.big}>~bb</span>
        </span>
      ),
    },
  ]
  return (
    <div className={styles.sheet}>
      <div className={styles.logos} style={{ color: colour }}>
        {options.map(({ name, mark }) => (
          <figure key={name} className={styles.logo}>
            <div className={styles.mark}>{mark}</div>
            <figcaption>{name}</figcaption>
          </figure>
        ))}
      </div>
      <button type="button" onClick={() => setHue((value) => value + 1)}>
        Next colour
      </button>
    </div>
  )
}
