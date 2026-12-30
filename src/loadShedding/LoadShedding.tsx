import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { cheatsWorkAt } from '../cheats/cheat-paths'
import { useCheatState } from '../cheats/cheat-store'
import { breakersDown, formatCountdown, MAX_STAGE, Outage } from './load-shedding'
import styles from './LoadShedding.module.scss'
import { endLoadShedding } from './outage-store'

const TICK_MS = 250

function Dark({ stage, endsAt }: Outage) {
  const darkRef = useRef<HTMLDivElement>(null)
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
    <>
      <div ref={darkRef} className={styles.dark} aria-hidden="true" />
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
          <p className={styles.stage} role="status">
            Stage {stage} load shedding
          </p>
          <p className={styles.back}>
            Power is back in <span className={styles.time}>{formatCountdown(left)}</span>
          </p>
        </div>
        <button type="button" className={styles.button} onClick={endLoadShedding}>
          Start the generator
        </button>
      </div>
    </>
  )
}

/** Turns the page dark, with the pointer as a torch, until the power comes back. */
export function LoadShedding() {
  const { outage } = useCheatState()
  const { pathname } = useLocation()
  return outage && cheatsWorkAt(pathname) && <Dark key={outage.endsAt} {...outage} />
}
