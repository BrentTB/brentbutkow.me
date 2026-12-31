import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useMediaQuery } from '../components/utils/useMediaQuery'
import { screensaverStartsAt } from '../screensaver/screensaver-paths'
import styles from './Grapple.module.scss'
import { stopGrapple, useGrappleOut } from './grapple-store'
import { GRAPPLE_CONTROLS, useGrapple } from './useGrapple'

function Ball() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  useGrapple(canvasRef, still, stopGrapple)
  return (
    <>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div className={styles.controls} {...{ [GRAPPLE_CONTROLS]: '' }}>
        <p className={styles.hint} role="status">
          {still
            ? 'Hold anywhere to pick up the ball.'
            : 'Hold anywhere to hook the ball. Let go to throw it.'}
        </p>
        <button type="button" className={styles.away} onClick={stopGrapple}>
          Put it away
        </button>
      </div>
    </>
  )
}

/** A ball on a grapple, over whichever page is open. The games need the mouse for themselves. */
export function Grapple() {
  const out = useGrappleOut()
  const { pathname } = useLocation()
  const isWelcome = screensaverStartsAt(pathname)

  useEffect(() => {
    if (out && !isWelcome) stopGrapple()
  }, [out, isWelcome])

  return out && isWelcome ? <Ball /> : null
}
