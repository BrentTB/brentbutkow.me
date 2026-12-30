import { findDebris } from '../cheats/effects/debris/find-debris'
import { createLayer, createShard, sourcesOf } from '../cheats/effects/debris/overlay'
import { everyFrame, onPanel } from './overlay-canvas'

const GRAVITY = 1800
const BOUNCE = 0.25
const PASSES = 4
const FRICTION = 0.9

type Body = {
  shard: HTMLElement | SVGElement
  homeX: number
  homeY: number
  x: number
  y: number
  vx: number
  vy: number
  width: number
  height: number
  tilt: number
}

/** Everything on screen drops into a heap. Pick pieces up and throw them. */
export function startGravity(): () => void {
  const debris = findDebris(document.getElementById('root')!)
  const layer = createLayer()
  // Pieces are placed on the page, and the page can't scroll while they are loose.
  const floor = window.scrollY + window.innerHeight
  const right = document.documentElement.clientWidth
  const bodies: Body[] = debris.map((piece) => {
    const shard = createShard(piece)
    layer.append(shard)
    const x = piece.left + window.scrollX
    const y = piece.top + window.scrollY
    return {
      shard,
      homeX: x,
      homeY: y,
      x,
      y,
      vx: (Math.random() - 0.5) * 160,
      vy: -Math.random() * 120,
      width: piece.width,
      height: piece.height * 0.8,
      tilt: 0,
    }
  })
  document.body.append(layer)
  const hidden = sourcesOf(debris).map((source) =>
    source.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' })
  )
  document.documentElement.style.overflow = 'hidden'

  let held: Body | null = null
  let grip = { x: 0, y: 0 }
  let mouse = { x: 0, y: 0 }

  const separate = (a: Body, b: Body) => {
    const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
    const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
    if (overlapX <= 0 || overlapY <= 0) return
    if (overlapY <= overlapX) {
      const [upper, lower] = a.y < b.y ? [a, b] : [b, a]
      upper.y -= overlapY * 0.8
      lower.y += overlapY * 0.2
      if (upper.vy > lower.vy) {
        const shared = (upper.vy + lower.vy) / 2
        upper.vy = shared - Math.abs(upper.vy - shared) * BOUNCE
        lower.vy = shared
      }
      upper.vx *= FRICTION
    } else {
      const push = (a.x < b.x ? -overlapX : overlapX) / 2
      a.x += push
      b.x -= push
      const speed = a.vx
      a.vx = b.vx * 0.6
      b.vx = speed * 0.6
    }
  }

  const contain = (body: Body) => {
    if (body.y + body.height > floor) {
      body.y = floor - body.height
      if (body.vy > 0) body.vy *= -BOUNCE
      body.vx *= FRICTION
    }
    if (body.x < 0) {
      body.x = 0
      body.vx = Math.abs(body.vx) * 0.5
    }
    if (body.x + body.width > right) {
      body.x = right - body.width
      body.vx = -Math.abs(body.vx) * 0.5
    }
  }

  const stop = everyFrame((dt) => {
    for (const body of bodies) {
      if (body === held) {
        const x = mouse.x - grip.x
        const y = mouse.y - grip.y
        body.vx = (x - body.x) / dt / 2
        body.vy = (y - body.y) / dt / 2
        body.x = x
        body.y = y
        continue
      }
      body.vy += GRAVITY * dt
      body.x += body.vx * dt
      body.y += body.vy * dt
      contain(body)
    }
    for (let pass = 0; pass < PASSES; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) separate(bodies[i], bodies[j])
      }
      bodies.forEach(contain)
    }
    for (const body of bodies) {
      const lean = Math.max(-25, Math.min(25, body.vx * 0.05))
      body.tilt += (lean - body.tilt) * 0.2
      body.shard.style.transform = `translate(${body.x - body.homeX}px, ${body.y - body.homeY}px) rotate(${body.tilt}deg)`
    }
  })

  const onDown = (event: PointerEvent) => {
    if (onPanel(event)) return
    event.preventDefault()
    mouse = { x: event.pageX, y: event.pageY }
    held =
      bodies.find(
        (body) =>
          mouse.x > body.x - 6 &&
          mouse.x < body.x + body.width + 6 &&
          mouse.y > body.y - 6 &&
          mouse.y < body.y + body.height + 6
      ) ?? null
    if (held) grip = { x: mouse.x - held.x, y: mouse.y - held.y }
  }
  const onMove = (event: PointerEvent) => (mouse = { x: event.pageX, y: event.pageY })
  const onUp = () => (held = null)
  const onClick = (event: MouseEvent) => {
    if (!onPanel(event)) {
      event.preventDefault()
      event.stopPropagation()
    }
  }
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('click', onClick, true)
  return () => {
    stop()
    hidden.forEach((animation) => animation.cancel())
    layer.remove()
    document.documentElement.style.overflow = ''
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('click', onClick, true)
  }
}
