import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { getProgress } from '../achievements/visitor-achievements'
import { useFunMode } from '../contexts/useFunMode'
import { slipCopy } from './data'
import { receipt } from './receipt'
import styles from './TillSlip.module.scss'
import { pagesThisVisit } from './visit'

/**
 * What a page prints as in Fun mode: a till slip for the visit, in place of the page. It only exists while
 * the browser is printing, and the print styles hide the rest of the page only when it is there.
 */
export function TillSlip() {
  const { isFunMode } = useFunMode()
  const [slip, setSlip] = useState<string[] | null>(null)

  useEffect(() => {
    if (!isFunMode) return
    // The browser takes its copy as soon as this returns, so React can't leave the update for later.
    const onBeforePrint = () =>
      flushSync(() =>
        setSlip(
          receipt({
            now: new Date(),
            progress: getProgress(),
            pages: pagesThisVisit(),
            openMs: performance.now(),
          })
        )
      )
    const onAfterPrint = () => setSlip(null)
    window.addEventListener('beforeprint', onBeforePrint)
    window.addEventListener('afterprint', onAfterPrint)
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint)
      window.removeEventListener('afterprint', onAfterPrint)
      setSlip(null)
    }
  }, [isFunMode])

  return slip ? (
    <div className={styles.slip} data-till-slip aria-hidden="true">
      <pre className={styles.lines}>{slip.join('\n')}</pre>
      <div className={styles.barcode} />
      <p className={styles.number}>{slipCopy.barcode}</p>
    </div>
  ) : null
}
