import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { CloseButton } from '../components/utils/CloseButton'
import { useDialogChrome } from '../components/utils/useDialogChrome'
import { useMediaQuery } from '../components/utils/useMediaQuery'
import { Move } from './controls'
import { Door, mazeCopy } from './data'
import styles from './Maze.module.scss'
import { closeMaze } from './maze-store'
import { MazeMap } from './MazeMap'
import { useMaze } from './useMaze'

const pad = [
  { move: Move.turnLeft, label: 'Turn left', turn: -90 },
  { move: Move.forward, label: 'Walk forward', turn: 0 },
  { move: Move.back, label: 'Walk back', turn: 180 },
  { move: Move.turnRight, label: 'Turn right', turn: 90 },
]

/** A first-person maze drawn in text, where the doors are the site's pages. */
export function Maze() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const markerRef = useRef<SVGGElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { panelRef } = useDialogChrome(closeMaze, viewRef)
  const navigate = useNavigate()

  const enter = ({ path }: Door) => {
    closeMaze()
    navigate(path)
  }
  const { ahead, press, release, step } = useMaze({ canvasRef, markerRef, still, onEnter: enter })

  return (
    <div
      ref={panelRef}
      className={styles.maze}
      role="dialog"
      aria-modal="true"
      aria-label={mazeCopy.name}
    >
      {/* An application: the arrow keys walk, so a screen reader has to pass them on. */}
      <div
        ref={viewRef}
        className={styles.view}
        role="application"
        aria-label={mazeCopy.hint}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      </div>
      <div className={styles.side}>
        <CloseButton className={styles.close} label={mazeCopy.leave} onClick={closeMaze} />
        <MazeMap ref={markerRef} />
        <div className={styles.door} role="status">
          {ahead ? (
            <button type="button" className={styles.enter} onClick={() => enter(ahead)}>
              {mazeCopy.open(ahead.label)}
            </button>
          ) : (
            <p className={styles.hint}>
              <span className={styles.forKeys}>{mazeCopy.hint}</span>
              <span className={styles.forTouch}>{mazeCopy.touchHint}</span>
            </p>
          )}
        </div>
        <div className={styles.pad}>
          {pad.map(({ move, label, turn }) => (
            <button
              key={move}
              type="button"
              aria-label={label}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture?.(event.pointerId)
                press(move)
              }}
              onPointerUp={() => release(move)}
              onPointerCancel={() => release(move)}
              onContextMenu={(event) => event.preventDefault()}
              // A click with no pointer behind it comes from a keyboard or a screen reader.
              onClick={({ detail }) => {
                if (detail === 0) step(move)
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" style={{ rotate: `${turn}deg` }}>
                <path d="M12 4v16M5 11l7-7 7 7" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
