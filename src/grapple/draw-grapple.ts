import { BALL_RADIUS, HookState, Swing } from './swing'

type Palette = { rope: string; ball: string; ink: string; font: string }

/** The site's own colours and lettering, read once so nothing is looked up while it draws. */
export function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement)
  return {
    rope: css.getPropertyValue('--muted'),
    ball: css.getPropertyValue('--accent'),
    ink: css.getPropertyValue('--on-accent'),
    font: css.getPropertyValue('--font-mono') || 'monospace',
  }
}

export function drawGrapple(
  ctx: CanvasRenderingContext2D,
  { ball, hook }: Swing,
  { rope, ball: gold, ink, font }: Palette
) {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (hook.state !== HookState.away) {
    ctx.strokeStyle = rope
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(ball.x, ball.y)
    ctx.lineTo(hook.x, hook.y)
    ctx.stroke()
    ctx.fillStyle = gold
    ctx.font = `700 18px ${font}`
    ctx.fillText('x', hook.x, hook.y)
  }
  ctx.save()
  ctx.translate(ball.x, ball.y)
  ctx.rotate(ball.spin)
  ctx.fillStyle = gold
  ctx.beginPath()
  ctx.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = ink
  ctx.font = `700 13px ${font}`
  ctx.fillText('bb', 0, 0)
  ctx.restore()
}
