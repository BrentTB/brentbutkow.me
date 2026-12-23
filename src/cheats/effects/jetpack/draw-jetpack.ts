import type { Exhaust } from './exhaust'
import type { Body } from './jetpack-physics'

export type Palette = {
  ink: string
  arrow: string
  tank: string
  shine: string
  metal: string
  hot: string
}

export function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement)
  const token = (name: string) => css.getPropertyValue(name).trim()
  return {
    ink: token('--bg'),
    arrow: token('--text'),
    tank: token('--danger'),
    shine: token('--accent-strong'),
    metal: token('--muted'),
    hot: token('--accent'),
  }
}

// Drawn around the tip of the arrow at (0, 0), which is the point that clicks.
const ARROW = [0, 0, 0, 27, 6.4, 21, 10.8, 31, 15.4, 29, 11, 19.4, 19.6, 19.4] as const
const TANKS = [15, 25] as const
const TANK_TOP = 11
const TANK_WIDTH = 9
const TANK_HEIGHT = 22
const NOZZLE_HEIGHT = 5
const NOZZLE_Y = TANK_TOP + TANK_HEIGHT + NOZZLE_HEIGHT
const PACK_CENTRE = (TANKS[0] + TANKS[1] + TANK_WIDTH) / 2
const OUTLINE = 2.5
/** The lowest drawn point below the tip, for standing it on a floor. */
export const PACK_HEIGHT = NOZZLE_Y

/** Where the exhaust leaves, in the same coordinates as the body. */
export const nozzleX = ({ x, tilt }: Body): number =>
  x + PACK_CENTRE * Math.cos(tilt) - NOZZLE_Y * Math.sin(tilt)
export const nozzleY = ({ y, tilt }: Body): number =>
  y + PACK_CENTRE * Math.sin(tilt) + NOZZLE_Y * Math.cos(tilt)

function tracePolygon(ctx: CanvasRenderingContext2D, points: readonly number[]) {
  ctx.beginPath()
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
}

function drawFlame(ctx: CanvasRenderingContext2D, x: number, length: number, color: string) {
  const width = TANK_WIDTH - 2
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x - width / 2, NOZZLE_Y - 1)
  ctx.quadraticCurveTo(x - width / 2, NOZZLE_Y + length * 0.5, x, NOZZLE_Y + length)
  ctx.quadraticCurveTo(x + width / 2, NOZZLE_Y + length * 0.5, x + width / 2, NOZZLE_Y - 1)
  ctx.fill()
}

export function drawExhaust(ctx: CanvasRenderingContext2D, exhaust: Exhaust, palette: Palette) {
  for (const { x, y, age, life } of exhaust.sparks) {
    if (age >= life) continue
    const spent = age / life
    // White-hot at the nozzle, then gold, then red, and grey smoke at the end.
    ctx.fillStyle =
      spent < 0.2
        ? palette.shine
        : spent < 0.45
          ? palette.hot
          : spent < 0.7
            ? palette.tank
            : palette.metal
    ctx.globalAlpha = 1 - spent * spent
    const size = 6 - spent * 3
    ctx.fillRect(x - size / 2, y - size / 2, size, size)
  }
  ctx.globalAlpha = 1
}

/** `flicker` runs 0 to 1. The arrow is left out once the visitor has their own cursor back. */
export function drawJetpack(
  ctx: CanvasRenderingContext2D,
  body: Body,
  palette: Palette,
  flicker: number,
  withArrow: boolean
) {
  ctx.save()
  ctx.translate(body.x, body.y)
  ctx.rotate(body.tilt)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = palette.ink
  ctx.lineWidth = OUTLINE * 2

  if (body.thrust > 0) {
    const length = 10 + body.thrust * 30 + flicker * 7
    for (const left of TANKS) {
      const x = left + TANK_WIDTH / 2
      drawFlame(ctx, x, length, palette.tank)
      drawFlame(ctx, x, length * 0.7, palette.hot)
      drawFlame(ctx, x, length * 0.4, palette.arrow)
    }
  }
  for (const left of TANKS) {
    ctx.fillStyle = palette.metal
    ctx.beginPath()
    ctx.rect(left + 1.5, TANK_TOP + TANK_HEIGHT - 1, TANK_WIDTH - 3, NOZZLE_HEIGHT)
    ctx.stroke()
    ctx.fill()
    ctx.fillStyle = palette.tank
    ctx.beginPath()
    ctx.roundRect(left, TANK_TOP, TANK_WIDTH, TANK_HEIGHT, TANK_WIDTH / 2)
    ctx.stroke()
    ctx.fill()
    ctx.fillStyle = palette.shine
    ctx.fillRect(left + 2, TANK_TOP + 5, 2, TANK_HEIGHT - 11)
  }
  if (withArrow) {
    tracePolygon(ctx, ARROW)
    ctx.stroke()
    ctx.fillStyle = palette.arrow
    ctx.fill()
  }
  ctx.restore()
}
