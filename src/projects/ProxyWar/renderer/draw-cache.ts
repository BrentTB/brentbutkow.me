// Everything buildable ahead of time: paths, palette, text metrics. Built once per page mount —
// the frame path never constructs a Path2D or measures text it has seen before.

import { ARENA_RULES } from '../data'

// Canvas palette. Bot identities stay nameable by a spectator ("the gold one", "the blue one");
// gold echoes the site accent, blue is its cold opposite.
export const PALETTE = {
  arenaFloor: '#0d1117',
  gridLine: 'rgba(148, 163, 184, 0.05)',
  wall: 'rgba(148, 163, 184, 0.25)',
  bots: ['#e0a84f', '#5b9dd9'] as const,
  botsDim: ['rgba(224, 168, 79, 0.35)', 'rgba(91, 157, 217, 0.35)'] as const,
  dead: '#3a4150',
  bubbleBg: 'rgba(13, 17, 23, 0.85)',
  bubbleText: '#c9d1d9',
  suddenDeathTint: 'rgba(214, 58, 58, 0.07)',
  ko: '#f0f3f6',
  mine: '#c65f4a', // hazard red-orange, dim while arming
  mineArmed: '#ff6b4a',
  debug: 'rgba(120, 255, 170, 0.8)',
} as const

export type DrawCache = {
  hull: Path2D // chassis at origin, facing +x
  barrel: Path2D // turret barrel at origin, facing +x
  mine: Path2D // hazard diamond at origin
  bubbleWidths: Map<string, number> // measured say-bubble text widths
}

export function createDrawCache(): DrawCache {
  const r = ARENA_RULES.botRadius

  const hull = new Path2D()
  hull.arc(0, 0, r, 0, Math.PI * 2)
  // Heading wedge — makes body orientation readable at a glance.
  hull.moveTo(r * 0.2, -r * 0.45)
  hull.lineTo(r * 0.85, 0)
  hull.lineTo(r * 0.2, r * 0.45)

  const barrel = new Path2D()
  barrel.rect(0, -2.5, r + 10, 5)

  const mine = new Path2D()
  const m = 5
  mine.moveTo(0, -m)
  mine.lineTo(m, 0)
  mine.lineTo(0, m)
  mine.lineTo(-m, 0)
  mine.closePath()

  return { hull, barrel, mine, bubbleWidths: new Map() }
}
