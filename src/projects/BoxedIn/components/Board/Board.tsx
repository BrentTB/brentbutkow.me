import { KeyboardEvent, PointerEvent, RefObject, useEffect, useRef } from 'react'
import { Spot } from '../../aim'
import { BoardScene } from './board-scene'
import { drawBoard } from './draw-board'
import { sizeCanvas } from './size-canvas'
import styles from './Board.module.scss'

/** How far above a finger the piece is held, in squares, so the finger does not hide it. */
export const TOUCH_LIFT = 2.5

const ARROWS: Partial<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

interface BoardProps {
  /** The page moves focus here when a piece is picked up from the keyboard. */
  canvasRef: RefObject<HTMLCanvasElement>
  scene: BoardScene
  label: string
  /** A piece is in hand, so the pointer and arrows aim it. */
  isHolding: boolean
  /** Aims at a point, in squares from the top left. */
  onAim: (point: Spot) => void
  onNudge: (dx: number, dy: number) => void
  onPlace: () => void
}

/**
 * The board, drawn on a canvas and redrawn only when the scene or its size changes. A mouse places with
 * a click. A finger only aims, because letting go of the glass is how you look at where it landed.
 */
export function Board({ canvasRef, scene, label, isHolding, onAim, onNudge, onPlace }: BoardProps) {
  const sceneRef = useRef(scene)
  sceneRef.current = scene

  const draw = useRef(() => {
    const canvas = canvasRef.current
    const ctx = canvas === null ? null : sizeCanvas(canvas)
    if (canvas !== null && ctx !== null) drawBoard(ctx, canvas.clientWidth, sceneRef.current)
  }).current

  useEffect(draw, [draw, scene])
  useEffect(() => {
    if (canvasRef.current === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(draw)
    observer.observe(canvasRef.current)
    return () => observer.disconnect()
  }, [canvasRef, draw])

  const aim = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isHolding) return
    const box = event.currentTarget.getBoundingClientRect()
    const unit = box.width / scene.size
    onAim({
      x: (event.clientX - box.left) / unit,
      y: (event.clientY - box.top) / unit - (event.pointerType === 'touch' ? TOUCH_LIFT : 0),
    })
  }

  const onPointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    if (isHolding && event.pointerType === 'mouse' && event.button === 0) onPlace()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    if (!isHolding || event.metaKey || event.ctrlKey || event.altKey) return
    const arrow = ARROWS[event.key]
    if (arrow !== undefined) {
      event.preventDefault()
      onNudge(arrow[0], arrow[1])
    } else if (event.key === 'Enter') {
      event.preventDefault()
      onPlace()
    }
  }

  return (
    <canvas
      ref={canvasRef}
      className={styles.board}
      // One control that the arrow keys drive, which is what the application role is for.
      // eslint-disable-next-line jsx-a11y/no-interactive-element-to-noninteractive-role
      role="application"
      aria-label={label}
      tabIndex={0}
      data-holding={isHolding || undefined}
      onPointerDown={aim}
      onPointerMove={aim}
      onPointerUp={onPointerUp}
      onKeyDown={onKeyDown}
    />
  )
}
