import { CSSProperties, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { unlock, VisitorAchievement } from '../achievements/visitor-achievements'
import { useMediaQuery } from '../components/utils/useMediaQuery'
import { useFunMode } from '../contexts/useFunMode'
import { logoAt, planFlight } from './bounce'
import { logoPath } from './logo-path'
import styles from './Screensaver.module.scss'
import { screensaverStartsAt } from './screensaver-paths'
import { startScreensaver, stopScreensaver, useScreensaverRunning } from './screensaver-store'
import { useDismissOnInput } from './useDismissOnInput'
import { useIdleStart } from './useIdleStart'

/** Hues in the order the logo takes them. Neighbours, and every second one, are far apart. */
const HUES = [38, 190, 320, 95, 265, 10, 150, 220]

const colourFor = (bounces: number) => `hsl(${HUES[bounces % HUES.length]} 85% 66%)`

const CELEBRATION: Keyframe[] = [
  { scale: 1, filter: 'brightness(1)' },
  { scale: 1.35, filter: 'brightness(1.8)', offset: 0.25 },
  { scale: 1, filter: 'brightness(1)' },
]
const CELEBRATION_MS = 900

function BouncingLogo({ still, path }: { still: boolean; path: string }) {
  const screenRef = useRef<HTMLDivElement>(null)
  const logoRef = useRef<HTMLDivElement>(null)
  const markRef = useRef<HTMLDivElement>(null)
  useDismissOnInput(stopScreensaver)

  useEffect(() => {
    const screen = screenRef.current
    const logo = logoRef.current
    if (!screen || !logo || still) return
    const flight = planFlight(Math.random)
    const room = { width: 0, height: 0 }
    const measure = () => {
      room.width = screen.clientWidth - logo.offsetWidth
      room.height = screen.clientHeight - logo.offsetHeight
    }
    measure()
    window.addEventListener('resize', measure)

    let frame = 0
    let startedAt: number | null = null
    let hitCorner = false
    const draw = (now: number) => {
      startedAt ??= now
      const elapsed = now - startedAt
      const { x, y, bounces } = logoAt(elapsed, flight, room)
      logo.style.transform = `translate(${x}px, ${y}px)`
      logo.style.color = colourFor(bounces)
      if (!hitCorner && elapsed >= flight.cornerAtMs) {
        hitCorner = true
        unlock(VisitorAchievement.sawCornerHit)
        markRef.current?.animate?.(CELEBRATION, { duration: CELEBRATION_MS, easing: 'ease-out' })
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
    }
  }, [still])

  return (
    <div ref={screenRef} className={styles.screen} aria-hidden="true">
      <div
        ref={logoRef}
        className={still ? `${styles.logo} ${styles.still}` : styles.logo}
        style={{ '--letters': path.length } as CSSProperties}
      >
        <div ref={markRef} className={styles.mark}>
          <span className={styles.name}>~bb</span>
          <span className={styles.disc}>
            <span className={styles.letters}>{path}</span>
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * The bouncing ~bb. Starts by itself once a Fun-mode page is left alone, or from the terminal in either
 * mode. Under reduced motion it never starts by itself, and the logo sits still.
 */
export function Screensaver() {
  const { isFunMode } = useFunMode()
  const { pathname } = useLocation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const running = useScreensaverRunning()
  useIdleStart(isFunMode && !still && !running && screensaverStartsAt(pathname), startScreensaver)

  // Going back or forward, which no key or click on the page announces, counts as coming back too.
  useEffect(() => stopScreensaver, [pathname])

  return running ? <BouncingLogo still={still} path={logoPath(pathname)} /> : null
}
