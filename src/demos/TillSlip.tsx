import { useState } from 'react'
import { getProgress } from '../achievements/visitor-achievements'
import { VISITOR_ACHIEVEMENT_ORDER } from '../achievements/data'
import { contactPlatforms } from '../pages/ContactMe/data'
import styles from './demos.module.scss'

const WIDTH = 34
const line = (left: string, right: string) =>
  left.slice(0, WIDTH - right.length - 1).padEnd(WIDTH - right.length) + right
const centre = (text: string) =>
  ' '.repeat(Math.max(0, Math.floor((WIDTH - text.length) / 2))) + text
const RULE = '-'.repeat(WIDTH)

/** What printing a page in Fun mode would give. */
export function TillSlip() {
  const [now] = useState(() => new Date())
  const { unlocked, visited } = getProgress()
  const minutes = Math.max(1, Math.round(performance.now() / 60_000))
  const pages = visited.length > 0 ? visited : ['/']
  const slip = [
    centre('BRENT BUTKOW'),
    centre('brentbutkow.me'),
    centre('South Africa'),
    '',
    line(now.toLocaleDateString('en-ZA'), now.toLocaleTimeString('en-ZA')),
    line('Till 404', 'Cashier: Brent'),
    RULE,
    ...pages.map((path) => line(path === '/' ? '~' : `~${path}`, 'R0.00')),
    line(`Trophies ${unlocked.length} of ${VISITOR_ACHIEVEMENT_ORDER.length}`, 'R0.00'),
    line('Dad jokes', 'No refunds'),
    line('Plastic bag', 'R1.50'),
    RULE,
    line('TOTAL', 'R1.50'),
    line('VAT incl. 15%', 'R0.20'),
    line('Time in store', `${minutes} min`),
    RULE,
    centre('Thank you for shopping with me'),
    centre('Keep your slip for returns'),
    centre(contactPlatforms[0].shownName),
  ].join('\n')
  return (
    <div className={styles.sheet}>
      <div className={styles.slip}>
        <pre>{slip}</pre>
        <div className={styles.barcode} />
        <p>0 404 418 1993 7</p>
      </div>
    </div>
  )
}
