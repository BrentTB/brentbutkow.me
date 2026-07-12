// Arena → canvas letterbox mapping. All renderer drawing happens in world units under a single
// setTransform derived from this view.

import { ARENA_RULES } from '../data'

export type ArenaView = {
  scale: number // world units → CSS px
  offsetX: number // CSS px letterbox origin
  offsetY: number
  cssWidth: number
  cssHeight: number
  dpr: number
}

export function computeView(cssWidth: number, cssHeight: number, dpr: number): ArenaView {
  const scale = Math.min(cssWidth / ARENA_RULES.arenaWidth, cssHeight / ARENA_RULES.arenaHeight)
  return {
    scale,
    offsetX: (cssWidth - ARENA_RULES.arenaWidth * scale) / 2,
    offsetY: (cssHeight - ARENA_RULES.arenaHeight * scale) / 2,
    cssWidth,
    cssHeight,
    dpr,
  }
}

/** Applies the device-pixel + letterbox transform so subsequent drawing is in world units. */
export function applyViewTransform(ctx: CanvasRenderingContext2D, view: ArenaView): void {
  ctx.setTransform(
    view.scale * view.dpr,
    0,
    0,
    view.scale * view.dpr,
    view.offsetX * view.dpr,
    view.offsetY * view.dpr
  )
}
