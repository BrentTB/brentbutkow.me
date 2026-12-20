import { useEffect, useRef, useState } from 'react'
import styles from './FitNote.module.scss'

interface FitNoteProps {
  /** The whole note, shown when it fits on one line. */
  full: string
  /** What is left when it does not, so the line never cuts off mid-phrase. */
  short: string
}

/**
 * The full note when it fits on one line, else the short one. A hidden copy of the full text is measured
 * against the space, so it switches back as soon as there is room again. Starts on the full note, which
 * is also what the prerendered page shows.
 */
export function FitNote({ full, short }: FitNoteProps) {
  const boxRef = useRef<HTMLSpanElement>(null)
  const probeRef = useRef<HTMLSpanElement>(null)
  const [fits, setFits] = useState(true)

  useEffect(() => {
    const box = boxRef.current
    const probe = probeRef.current
    if (box === null || probe === null) return
    const measure = () => setFits(probe.offsetWidth <= box.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [full])

  return (
    <span ref={boxRef} className={styles.fitNote}>
      <span ref={probeRef} className={styles.probe} aria-hidden="true">
        {full}
      </span>
      {fits ? full : short}
    </span>
  )
}
