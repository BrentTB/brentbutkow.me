// Render-local particles spawned from state.events. Cosmetic only and outside the determinism
// fence, so Math.random is fine here. A fixed pool is allocated once — the frame path recycles
// slots instead of allocating.

import { ArenaEventType, type ArenaState } from '../engine/types'
import { PALETTE } from './draw-cache'

type Particle = {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  life: number // seconds remaining
  maxLife: number
  size: number
  color: string
}

export type Fx = { particles: Particle[]; cursor: number }

const POOL_SIZE = 512

export function createFx(): Fx {
  const particles: Particle[] = []
  for (let i = 0; i < POOL_SIZE; i++) {
    particles.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      color: PALETTE.ko,
    })
  }
  return { particles, cursor: 0 }
}

export function resetFx(fx: Fx): void {
  for (const p of fx.particles) p.active = false
}

function emit(
  fx: Fx,
  count: number,
  x: number,
  y: number,
  speed: number,
  life: number,
  size: number,
  color: string
): void {
  for (let i = 0; i < count; i++) {
    const p = fx.particles[fx.cursor]
    fx.cursor = (fx.cursor + 1) % fx.particles.length
    const angle = Math.random() * Math.PI * 2
    const v = speed * (0.3 + Math.random() * 0.7)
    p.active = true
    p.x = x
    p.y = y
    p.vx = Math.cos(angle) * v
    p.vy = Math.sin(angle) * v
    p.life = life * (0.5 + Math.random() * 0.5)
    p.maxLife = p.life
    p.size = size
    p.color = color
  }
}

/** Spawns cosmetics for one tick's events — call once per newly-shown tick during playback. */
export function spawnEffectsForTick(fx: Fx, state: ArenaState): void {
  for (const event of state.events) {
    const color = PALETTE.bots[event.botId % PALETTE.bots.length]
    switch (event.type) {
      case ArenaEventType.fire:
        emit(fx, 3, event.x, event.y, 60, 0.15, 2, color)
        break
      case ArenaEventType.bulletHit:
        emit(fx, 10, event.x, event.y, 140, 0.35, 2.5, color)
        break
      case ArenaEventType.ram:
        emit(fx, 6, event.x, event.y, 100, 0.3, 2, PALETTE.wall)
        break
      case ArenaEventType.wallHit:
        emit(fx, 4, event.x, event.y, 50, 0.2, 1.5, PALETTE.wall)
        break
      case ArenaEventType.dash:
        emit(fx, 5, event.x, event.y, 70, 0.25, 2, color)
        break
      case ArenaEventType.mineDrop:
        emit(fx, 3, event.x, event.y, 30, 0.3, 1.5, PALETTE.mine)
        break
      case ArenaEventType.mineExplode:
        emit(fx, 20, event.x, event.y, 180, 0.5, 3, PALETTE.mineArmed)
        break
      case ArenaEventType.death:
        emit(fx, 42, event.x, event.y, 220, 0.9, 3.5, color)
        emit(fx, 16, event.x, event.y, 90, 1.2, 2, PALETTE.ko)
        break
      // regain/suddenDeath: bookkeeping events, no visual.
    }
  }
}

export function updateFx(fx: Fx, dt: number): void {
  for (const p of fx.particles) {
    if (!p.active) continue
    p.life -= dt
    if (p.life <= 0) {
      p.active = false
      continue
    }
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vx *= 0.94
    p.vy *= 0.94
  }
}

export function drawFx(ctx: CanvasRenderingContext2D, fx: Fx): void {
  for (const p of fx.particles) {
    if (!p.active) continue
    ctx.globalAlpha = p.life / p.maxLife
    ctx.fillStyle = p.color
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
  }
  ctx.globalAlpha = 1
}
