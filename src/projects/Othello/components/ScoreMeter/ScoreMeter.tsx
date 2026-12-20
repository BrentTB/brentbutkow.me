import { cssVars } from '../../../../utils/css-vars'
import styles from './ScoreMeter.module.scss'

interface ScoreMeterProps {
  dark: number
  light: number
}

/** Who is ahead, at a glance: dark fills from the left, light from the right. The seats carry the counts. */
export function ScoreMeter({ dark, light }: ScoreMeterProps) {
  const total = dark + light
  // An empty board would divide by zero; the opening position never is, but guard it anyway.
  const darkShare = total === 0 ? 50 : (dark / total) * 100
  return (
    <div className={styles.meter} aria-hidden="true">
      <span className={styles.dark} style={cssVars({ '--dark-share': `${darkShare}%` })} />
    </div>
  )
}
