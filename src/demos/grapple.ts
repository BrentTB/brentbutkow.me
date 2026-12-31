import { everyFrame } from '../utils/every-frame'
import { onPanel, overlayCanvas } from './overlay-canvas'

const GRAVITY = 1500
const HOOK_SPEED = 3200
const REEL_SPEED = 260
const SHORTEST_ROPE = 40
const RADIUS = 13
const BOUNCE = 0.45
const STEER = 900
/** Rope left between the ball and the mouse it hangs from. */
const DANGLE_ROPE = 90
const DANGLE_REEL_SPEED = 900
const MAX_SPEED = 3200

type Point = { x: number; y: number }

/**
 * A little ball on a rope. Hold the mouse to fire the hook and swing, let go to fly. The hook catches where
 * the mouse went down, or with `toMouse` it holds on to the mouse itself and is carried about by it.
 */
function grapple(toMouse: boolean): () => void {
  const { ctx, remove } = overlayCanvas()
  const me = { x: window.innerWidth / 2, y: 120, vx: 0, vy: 0, spin: 0 }
  let target: Point | null = null
  let hook: Point | null = null
  let rope = 0
  let mouse: Point = { x: 0, y: 0 }
  const pull = { x: 0, y: 0 }

  const stop = everyFrame((dt) => {
    const { innerWidth: width, innerHeight: height } = window
    if (toMouse && target) target = { ...mouse }
    if (hook && target && rope === 0) {
      const dx = target.x - hook.x
      const dy = target.y - hook.y
      const left = Math.hypot(dx, dy)
      const move = HOOK_SPEED * dt
      if (left <= move) {
        hook = { ...target }
        rope = Math.max(SHORTEST_ROPE, Math.hypot(me.x - hook.x, me.y - hook.y))
      } else {
        hook.x += (dx / left) * move
        hook.y += (dy / left) * move
      }
    }

    // How fast the mouse carries the hook, smoothed because a mouse moves in jumps.
    if (toMouse && hook && rope > 0 && dt > 0) {
      pull.x += ((mouse.x - hook.x) / dt - pull.x) * 0.5
      pull.y += ((mouse.y - hook.y) / dt - pull.y) * 0.5
      hook = { ...mouse }
    } else {
      pull.x = pull.y = 0
    }

    me.vy += GRAVITY * dt
    if (rope > 0 && !toMouse) me.vx += Math.sign(mouse.x - me.x) * STEER * dt * 0.4
    me.x += me.vx * dt
    me.y += me.vy * dt
    if (hook && rope > 0) {
      const shortest = toMouse ? DANGLE_ROPE : SHORTEST_ROPE
      if (rope > shortest) {
        rope = Math.max(shortest, rope - (toMouse ? DANGLE_REEL_SPEED : REEL_SPEED) * dt)
      }
      const dx = me.x - hook.x
      const dy = me.y - hook.y
      const length = Math.hypot(dx, dy) || 1
      if (length > rope) {
        const nx = dx / length
        const ny = dy / length
        me.x = hook.x + nx * rope
        me.y = hook.y + ny * rope
        const outward = (me.vx - pull.x) * nx + (me.vy - pull.y) * ny
        if (outward > 0) {
          me.vx -= outward * nx
          me.vy -= outward * ny
        }
      }
    }
    const speed = Math.hypot(me.vx, me.vy)
    if (speed > MAX_SPEED) {
      me.vx *= MAX_SPEED / speed
      me.vy *= MAX_SPEED / speed
    }
    if (me.x < RADIUS || me.x > width - RADIUS) {
      me.x = Math.min(Math.max(me.x, RADIUS), width - RADIUS)
      me.vx *= -BOUNCE
    }
    if (me.y > height - RADIUS) {
      me.y = height - RADIUS
      me.vy *= -BOUNCE
      me.vx *= 0.96
    }
    if (me.y < RADIUS) {
      me.y = RADIUS
      me.vy *= -BOUNCE
    }
    me.spin += me.vx * dt * 0.03

    ctx.clearRect(0, 0, width, height)
    if (hook) {
      ctx.strokeStyle = '#a3a097'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(me.x, me.y)
      ctx.lineTo(hook.x, hook.y)
      ctx.stroke()
      ctx.fillStyle = '#e9b872'
      ctx.font = '700 18px "IBM Plex Mono", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('x', hook.x, hook.y)
    }
    ctx.save()
    ctx.translate(me.x, me.y)
    ctx.rotate(me.spin)
    ctx.fillStyle = '#e9b872'
    ctx.beginPath()
    ctx.arc(0, 0, RADIUS, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1a1407'
    ctx.font = '700 13px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('bb', 0, 0)
    ctx.restore()
  })

  const onDown = (event: PointerEvent) => {
    if (onPanel(event)) return
    event.preventDefault()
    mouse = { x: event.clientX, y: event.clientY }
    target = { ...mouse }
    hook = { x: me.x, y: me.y }
    rope = 0
  }
  const onMove = (event: PointerEvent) => (mouse = { x: event.clientX, y: event.clientY })
  const onUp = () => {
    hook = null
    target = null
    rope = 0
  }
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  document.body.style.userSelect = 'none'
  return () => {
    stop()
    remove()
    document.body.style.userSelect = ''
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
}

export const startGrapple = () => grapple(false)
export const startMouseGrapple = () => grapple(true)
