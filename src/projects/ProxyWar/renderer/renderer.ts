// Pure frame renderer: (ctx, state, view, cache, fx, options) → pixels. No sim knowledge beyond
// reading ArenaState; no per-frame allocation — paths/palette come prebuilt from the draw cache.

import { ARENA_RULES } from '../data'
import type { ArenaState, BotState } from '../engine/types'
import { PALETTE, type DrawCache } from './draw-cache'
import { applyViewTransform, type ArenaView } from './view'
import { drawFx, type Fx } from './effects'

export type RenderOptions = {
  /** Aim/velocity vectors on the canvas — dev-mode only (the panel shows the numbers). */
  debug: boolean
  /** 1 → 0 over the K.O. banner's life; null = no banner. */
  koProgress: number | null
}

const GRID_STEP = 100
const MAX_GUN_HEAT =
  ARENA_RULES.gunHeatBase + ARENA_RULES.gunHeatPerPower * ARENA_RULES.maxFirePower

function drawBot(
  ctx: CanvasRenderingContext2D,
  bot: BotState,
  cache: DrawCache,
  options: RenderOptions
): void {
  const color = bot.alive ? PALETTE.bots[bot.id % PALETTE.bots.length] : PALETTE.dead

  ctx.save()
  ctx.translate(bot.x, bot.y)

  // Speed streak: telegraphs a fast approach (dash or a committed ram charge) behind the hull.
  const speedFrac = Math.abs(bot.speed) / ARENA_RULES.maxSpeed
  if (bot.alive && speedFrac > 0.85) {
    const tail = ARENA_RULES.botRadius * (0.8 + speedFrac)
    const dir = bot.speed >= 0 ? -1 : 1
    ctx.globalAlpha = Math.min(0.5, (speedFrac - 0.85) * 1.5)
    ctx.strokeStyle = color
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(bot.heading) * tail * dir, Math.sin(bot.heading) * tail * dir)
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  // Chassis + heading wedge.
  ctx.rotate(bot.heading)
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.stroke(cache.hull)
  ctx.rotate(-bot.heading)

  if (bot.alive) {
    // Turret: barrel glows toward white while the gun is hot.
    ctx.rotate(bot.gunHeading)
    ctx.fillStyle = color
    ctx.fill(cache.barrel)
    if (bot.gunHeat > 0) {
      ctx.globalAlpha = Math.min(1, bot.gunHeat / MAX_GUN_HEAT)
      ctx.fillStyle = PALETTE.ko
      ctx.fill(cache.barrel)
      ctx.globalAlpha = 1
    }
    ctx.rotate(-bot.gunHeading)

    // Energy bar under the bot.
    const barWidth = ARENA_RULES.botRadius * 2.2
    const fill = Math.max(0, Math.min(1, bot.energy / ARENA_RULES.startEnergy))
    ctx.fillStyle = PALETTE.botsDim[bot.id % PALETTE.botsDim.length]
    ctx.fillRect(-barWidth / 2, ARENA_RULES.botRadius + 7, barWidth, 3.5)
    ctx.fillStyle = color
    ctx.fillRect(-barWidth / 2, ARENA_RULES.botRadius + 7, barWidth * fill, 3.5)
  }

  // Speech bubble — cosmetic, fades over its lifetime.
  if (bot.alive && bot.say !== '' && bot.sayTicksLeft > 0) {
    let width = cache.bubbleWidths.get(bot.say)
    if (width === undefined) {
      ctx.font = '11px "IBM Plex Mono", monospace'
      width = ctx.measureText(bot.say).width
      cache.bubbleWidths.set(bot.say, width)
    }
    const pad = 6
    const y = -ARENA_RULES.botRadius - 26
    ctx.globalAlpha = Math.min(1, bot.sayTicksLeft / (ARENA_RULES.sayDurationTicks / 3))
    ctx.fillStyle = PALETTE.bubbleBg
    ctx.strokeStyle = PALETTE.wall
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(-width / 2 - pad, y, width + pad * 2, 18, 4)
    ctx.fill()
    ctx.stroke()
    ctx.font = '11px "IBM Plex Mono", monospace'
    ctx.fillStyle = PALETTE.bubbleText
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(bot.say, 0, y + 9)
    ctx.globalAlpha = 1
  }

  if (options.debug && bot.alive) {
    // Velocity vector (heading-aligned) + gun aim ray.
    ctx.strokeStyle = PALETTE.debug
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(bot.heading) * bot.speed * 0.4, Math.sin(bot.heading) * bot.speed * 0.4)
    ctx.stroke()
    ctx.globalAlpha = 0.35
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(bot.gunHeading) * 900, Math.sin(bot.gunHeading) * 900)
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  ctx.restore()
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  state: ArenaState,
  view: ArenaView,
  cache: DrawCache,
  fx: Fx,
  options: RenderOptions
): void {
  // Letterbox clear in device pixels, then everything below is world units.
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, view.cssWidth * view.dpr, view.cssHeight * view.dpr)
  applyViewTransform(ctx, view)

  // Floor, grid, walls.
  ctx.fillStyle = PALETTE.arenaFloor
  ctx.fillRect(0, 0, ARENA_RULES.arenaWidth, ARENA_RULES.arenaHeight)
  ctx.strokeStyle = PALETTE.gridLine
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = GRID_STEP; x < ARENA_RULES.arenaWidth; x += GRID_STEP) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, ARENA_RULES.arenaHeight)
  }
  for (let y = GRID_STEP; y < ARENA_RULES.arenaHeight; y += GRID_STEP) {
    ctx.moveTo(0, y)
    ctx.lineTo(ARENA_RULES.arenaWidth, y)
  }
  ctx.stroke()
  ctx.strokeStyle = PALETTE.wall
  ctx.strokeRect(0.5, 0.5, ARENA_RULES.arenaWidth - 1, ARENA_RULES.arenaHeight - 1)

  // Mines: dim while arming (with a shrinking arm ring), bright and pulsing once live. Spectators
  // always see them even though the bots' sensors can't.
  for (const mine of state.mines) {
    const arming = mine.armTicksLeft > 0
    ctx.save()
    ctx.translate(mine.x, mine.y)
    if (arming) {
      const progress = 1 - mine.armTicksLeft / ARENA_RULES.mineArmTicks
      ctx.globalAlpha = 0.5
      ctx.strokeStyle = PALETTE.mine
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(0, 0, ARENA_RULES.mineTriggerRadius * (1 - progress), 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = PALETTE.mine
    } else {
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(state.tick * 0.2)
      ctx.fillStyle = PALETTE.mineArmed
    }
    ctx.fill(cache.mine)
    ctx.globalAlpha = 1
    ctx.restore()
  }

  // Bullets with a short tracer tail.
  for (const bullet of state.bullets) {
    const color = PALETTE.bots[bullet.ownerId % PALETTE.bots.length]
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.45
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(bullet.x - bullet.vx * 0.03, bullet.y - bullet.vy * 0.03)
    ctx.lineTo(bullet.x, bullet.y)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(bullet.x, bullet.y, ARENA_RULES.bulletRadius, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const bot of state.bots) drawBot(ctx, bot, cache, options)

  drawFx(ctx, fx)

  // Sudden-death klaxon tint, pulsing on the deterministic tick clock.
  if (state.suddenDeath) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.tick * 0.15)
    ctx.fillStyle = PALETTE.suddenDeathTint
    ctx.fillRect(0, 0, ARENA_RULES.arenaWidth, ARENA_RULES.arenaHeight)
    ctx.globalAlpha = 1
  }

  // K.O. banner — pops in and fades with koProgress.
  if (options.koProgress !== null) {
    const t = options.koProgress
    ctx.globalAlpha = Math.min(1, t * 4)
    ctx.font = '700 72px "IBM Plex Sans", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = PALETTE.ko
    ctx.fillText('K.O.', ARENA_RULES.arenaWidth / 2, ARENA_RULES.arenaHeight / 2)
    ctx.globalAlpha = 1
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0)
}
