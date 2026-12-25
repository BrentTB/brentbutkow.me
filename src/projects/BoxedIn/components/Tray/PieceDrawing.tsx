import { useEffect, useRef } from 'react'
import { ORIENTATIONS } from '../../engine/pieces'
import { drawPiece } from '../Board/draw-board'
import { sizeCanvas } from '../Board/size-canvas'
import styles from './Tray.module.scss'

/** The largest a square is drawn, so small pieces look small next to big ones. */
const MAX_UNIT = 12

/** One piece, centred, in its player's colour. Decorative: the button around it carries the name. */
export function PieceDrawing({ seat, orientation }: { seat: number; orientation: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas === null ? null : sizeCanvas(canvas)
    if (canvas === null || ctx === null) return
    const side = canvas.clientWidth
    const { cells, width, height } = ORIENTATIONS[orientation]
    const unit = Math.min(MAX_UNIT, side / Math.max(width, height))
    ctx.clearRect(0, 0, side, side)
    ctx.translate((side - width * unit) / 2, (side - height * unit) / 2)
    drawPiece(ctx, seat, cells, unit)
  }, [seat, orientation])

  return <canvas ref={canvasRef} className={styles.drawing} aria-hidden="true" />
}
