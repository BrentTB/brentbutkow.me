import { RefObject, useEffect } from 'react'
import { useElementSize } from '../../../../components/utils/useElementSize'
import { cssVars } from '../../../../utils/css-vars'
import { GridDimensions } from '../../maze-dungeon.types'
import { Run } from '../../engine/run'
import { useMarkerDrag } from '../../hooks/useMarkerDrag'
import styles from './GridCanvas.module.scss'

type GridCanvasProps = {
  run: Run<GridDimensions>
  canvasRef: RefObject<HTMLCanvasElement>
  label: string
  /** Called after the backing store is resized, so the page can repaint at the new resolution. */
  onResize(): void
  onMoveMarkers(start: number, goal: number): void
}

/**
 * One grid on screen. The canvas fills its box at the screen's real pixel density; the renderer letterboxes
 * the grid inside it, so the box can be any shape without stretching the cells.
 */
export function GridCanvas({ run, canvasRef, label, onResize, onMoveMarkers }: GridCanvasProps) {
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
    // Nothing to drag until the run has somewhere for its markers to stand.
    markers: run.start < 0 ? null : { grid: run.grid, start: run.start, goal: run.goal },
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
