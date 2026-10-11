import { RefObject, useEffect } from 'react'
import { useElementSize } from '../../../../components/utils/useElementSize'
import { cssVars } from '../../../../utils/css-vars'
import { MazeRun } from '../../engine/maze/maze-run'
import { useMarkerDrag } from '../../hooks/useMarkerDrag'
import styles from './MazeCanvas.module.scss'

type MazeCanvasProps = {
  run: MazeRun
  canvasRef: RefObject<HTMLCanvasElement>
  label: string
  /** Called after the backing store is resized, so the page can repaint at the new resolution. */
  onResize(): void
  onMoveMarkers(start: number, goal: number): void
}

/**
 * One maze on screen. The canvas fills its box at the screen's real pixel density; the renderer letterboxes
 * the grid inside it, so the box can be any shape without stretching the cells.
 */
export function MazeCanvas({ run, canvasRef, label, onResize, onMoveMarkers }: MazeCanvasProps) {
  const { width, height } = useElementSize(canvasRef)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width === 0 || height === 0) return
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    onResize()
  }, [canvasRef, width, height, onResize])

  const handlers = useMarkerDrag(canvasRef, {
    markers: { grid: run.grid, start: run.start, goal: run.goal },
    onMove: onMoveMarkers,
  })

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      style={cssVars({ '--grid-ratio': `${run.grid.width} / ${run.grid.height}` })}
      aria-label={label}
      {...handlers}
    />
  )
}
