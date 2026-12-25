import { Square } from '../../engine/pieces'
import { SEAT_LOOKS } from '../../seat-looks'
import { BoardScene } from './board-scene'

const BOARD_FILL = '#15181f'
const GRID_LINE = 'rgba(255, 255, 255, 0.075)'
const RECENT_LINE = 'rgba(255, 255, 255, 0.75)'
const FITS_LINE = '#fff'
const MISFIT_FILL = 'rgba(255, 255, 255, 0.22)'
const MISFIT_LINE = 'rgba(255, 255, 255, 0.5)'
/** What a colour becomes while someone else is being looked at. */
const GREY_RGB = '70, 73, 80'
const MARK_FILL = 'rgba(0, 0, 0, 0.3)'

const markPaths = new Map<number, Path2D>()

function markPath(seat: number): Path2D {
  let path = markPaths.get(seat)
  if (path === undefined) {
    path = new Path2D(SEAT_LOOKS[seat].mark)
    markPaths.set(seat, path)
  }
  return path
}

function fillMark(ctx: CanvasRenderingContext2D, seat: number, x: number, y: number, unit: number) {
  ctx.save()
  ctx.translate(x * unit, y * unit)
  ctx.scale(unit, unit)
  ctx.fill(markPath(seat))
  ctx.restore()
}

/** Traces the outside of a group of squares. */
function traceOutline(ctx: CanvasRenderingContext2D, squares: readonly Square[], unit: number) {
  const has = squareTest(squares)
  ctx.beginPath()
  const edge = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.moveTo(x1 * unit, y1 * unit)
    ctx.lineTo(x2 * unit, y2 * unit)
  }
  for (const [x, y] of squares) {
    if (!has(x, y - 1)) edge(x, y, x + 1, y)
    if (!has(x, y + 1)) edge(x, y + 1, x + 1, y + 1)
    if (!has(x - 1, y)) edge(x, y, x, y + 1)
    if (!has(x + 1, y)) edge(x + 1, y, x + 1, y + 1)
  }
  ctx.stroke()
}

function squareTest(squares: readonly Square[]): (x: number, y: number) => boolean {
  const keys = new Set(squares.map(([x, y]) => `${x},${y}`))
  return (x, y) => keys.has(`${x},${y}`)
}

/** Fills the squares as one block: a gap around the outside of the piece, none inside it. */
function fillBlock(ctx: CanvasRenderingContext2D, squares: readonly Square[], unit: number) {
  const has = squareTest(squares)
  for (const [x, y] of squares) {
    const left = has(x - 1, y) ? 0 : 1
    const top = has(x, y - 1) ? 0 : 1
    const right = has(x + 1, y) ? 0 : 1
    const bottom = has(x, y + 1) ? 0 : 1
    ctx.fillRect(x * unit + left, y * unit + top, unit - left - right, unit - top - bottom)
  }
}

/** Draws one piece: each square a raised tile carrying the colour's mark. */
export function drawPiece(
  ctx: CanvasRenderingContext2D,
  seat: number,
  squares: readonly Square[],
  unit: number,
  isGrey = false
) {
  const rgb = isGrey ? GREY_RGB : SEAT_LOOKS[seat].rgb
  ctx.fillStyle = `rgb(${rgb})`
  fillBlock(ctx, squares, unit)
  for (const [x, y] of squares) {
    // A lit rim with the face laid back over it, a touch low and right.
    ctx.fillStyle = `rgba(255, 255, 255, ${isGrey ? 0.06 : 0.2})`
    ctx.fillRect((x + 0.13) * unit, (y + 0.13) * unit, unit * 0.74, unit * 0.74)
    ctx.fillStyle = `rgba(${rgb}, 0.75)`
    ctx.fillRect((x + 0.18) * unit, (y + 0.18) * unit, unit * 0.69, unit * 0.69)
    ctx.fillStyle = MARK_FILL
    fillMark(ctx, seat, x, y, unit)
  }
}

/** Draws the whole board `side` pixels wide. */
export function drawBoard(ctx: CanvasRenderingContext2D, side: number, scene: BoardScene) {
  const { size, starts, pieces, dots, ghost } = scene
  const unit = side / size
  const squareOf = (cell: number): Square => [cell % size, Math.floor(cell / size)]

  ctx.fillStyle = BOARD_FILL
  ctx.fillRect(0, 0, side, side)
  ctx.strokeStyle = GRID_LINE
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let line = 0; line <= size; line++) {
    ctx.moveTo(line * unit, 0)
    ctx.lineTo(line * unit, side)
    ctx.moveTo(0, line * unit)
    ctx.lineTo(side, line * unit)
  }
  ctx.stroke()

  for (const { seat, cell } of starts) {
    const [x, y] = squareOf(cell)
    ctx.fillStyle = `rgba(${SEAT_LOOKS[seat].rgb}, 0.3)`
    ctx.fillRect(x * unit, y * unit, unit, unit)
    ctx.fillStyle = `rgb(${SEAT_LOOKS[seat].rgb})`
    fillMark(ctx, seat, x, y, unit)
  }

  for (const { seat, cells, isGrey } of pieces) {
    drawPiece(ctx, seat, cells.map(squareOf), unit, isGrey)
  }
  // After every piece, so a neighbour never covers half an outline.
  ctx.strokeStyle = RECENT_LINE
  ctx.lineWidth = 2
  for (const { cells, isRecent } of pieces) {
    if (isRecent) traceOutline(ctx, cells.map(squareOf), unit)
  }

  if (dots !== null) {
    ctx.fillStyle = `rgb(${SEAT_LOOKS[dots.seat].rgb})`
    for (const [x, y] of dots.cells.map(squareOf)) {
      ctx.beginPath()
      ctx.arc((x + 0.5) * unit, (y + 0.5) * unit, Math.max(2, unit * 0.13), 0, Math.PI * 2)
      ctx.fill()
    }
  }

  if (ghost !== null) {
    const squares = ghost.cells.map(squareOf)
    ctx.save()
    if (ghost.fits) {
      ctx.globalAlpha = 0.92
      drawPiece(ctx, ghost.seat, squares, unit)
    } else {
      ctx.fillStyle = MISFIT_FILL
      fillBlock(ctx, squares, unit)
    }
    ctx.strokeStyle = ghost.fits ? FITS_LINE : MISFIT_LINE
    ctx.lineWidth = 2
    traceOutline(ctx, squares, unit)
    ctx.restore()
  }
}
