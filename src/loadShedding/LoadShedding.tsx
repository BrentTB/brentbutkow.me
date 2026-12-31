import { CSSProperties, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { cheatsWorkAt } from '../cheats/cheat-paths'
import { useCheatState } from '../cheats/cheat-store'
import { useFunMode } from '../contexts/useFunMode'
import { breakersDown, FLICKER_MS, formatCountdown, MAX_STAGE, Outage } from './load-shedding'
import styles from './LoadShedding.module.scss'
import { endLoadShedding } from './outage-store'

const TICK_MS = 250

function Notice({ stage, endsAt }: Outage) {
  const [left, setLeft] = useState(() => endsAt - Date.now())
  const down = breakersDown(left)

  useEffect(() => {
    const tick = () => {
      const remaining = endsAt - Date.now()
      if (remaining <= 0) endLoadShedding()
      else setLeft(remaining)
    }
    tick()
    const timer = setInterval(tick, TICK_MS)
    return () => clearInterval(timer)
  }, [endsAt])

  return (
    <div className={styles.notice}>
      <div className={styles.board} aria-hidden="true">
        {Array.from({ length: MAX_STAGE }, (_, index) => (
          <span
            key={index}
            className={index < down ? `${styles.breaker} ${styles.tripped}` : styles.breaker}
          />
        ))}
      </div>
      <div>
        <p className={styles.stage} aria-hidden="true">
          Stage {stage} load shedding
        </p>
        <p className={styles.back}>
          Power is back in <span className={styles.time}>{formatCountdown(left)}</span>
        </p>
      </div>
      <button type="button" className={styles.button} onClick={endLoadShedding}>
        <svg className={styles.bolt} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13.5 1.5 4 14h6.5L9 22.5 20 9.5h-7Z" />
        </svg>
        Start the generator
      </button>
    </div>
  )
}

type DarkProps = {
  /** The power is on its way back, so the lights flicker on. */
  returning: boolean
}

function Dark({ returning }: DarkProps) {
  const darkRef = useRef<HTMLDivElement>(null)

  // The torch follows the pointer, a tap, and the keyboard's focus.
  useEffect(() => {
    const shineAt = (x: number, y: number) => {
      darkRef.current?.style.setProperty('--x', `${x}px`)
      darkRef.current?.style.setProperty('--y', `${y}px`)
    }
    const onPointer = ({ clientX, clientY }: PointerEvent) => shineAt(clientX, clientY)
    const onFocus = ({ target }: FocusEvent) => {
      if (!(target instanceof Element) || !target.matches(':focus-visible')) return
      const { left, top, width, height } = target.getBoundingClientRect()
      shineAt(left + width / 2, top + height / 2)
    }
    window.addEventListener('pointermove', onPointer)
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('focusin', onFocus)
    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('focusin', onFocus)
    }
  }, [])

  return (
    <div
      ref={darkRef}
      className={returning ? `${styles.dark} ${styles.returning}` : styles.dark}
      style={{ '--flicker': `${FLICKER_MS}ms` } as CSSProperties}
      aria-hidden="true"
    />
  )
}

/** Turns the page dark, with the pointer as a torch, until the power comes back. */
export function LoadShedding() {
  const { outage } = useCheatState()
  const { isFunMode } = useFunMode()
  const { pathname } = useLocation()
  const [last, setLast] = useState(outage)
  if (outage && outage !== last) setLast(outage)

  // However the outage ends, the dark stays long enough for the lights to flicker back on.
  useEffect(() => {
    if (outage || !last) return
    const timer = setTimeout(() => setLast(null), FLICKER_MS)
    return () => clearTimeout(timer)
  }, [outage, last])

  const allowed = isFunMode && cheatsWorkAt(pathname)
  const shown = allowed ? outage : null
  const dark = allowed ? (outage ?? last) : null
  // The live region is always mounted, so screen readers hear the first outage too.
  return (
    <>
      <p className={styles.srOnly} role="status">
        {shown && `Stage ${shown.stage} load shedding`}
      </p>
      {dark && <Dark key={dark.endsAt} returning={!shown} />}
      {shown && <Notice key={`notice ${shown.endsAt}`} {...shown} />}
    </>
  )
}
