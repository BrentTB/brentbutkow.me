import type { Rng } from '../../../utils/rng'
import type { Debris } from '../debris/find-debris'

export type Blast = { x: number; y: number; debris: Debris[] }

/** One explosion takes out this much of the page. */
const CELL = { width: 320, height: 120 } as const

/** Groups nearby debris into explosions, in reading order. */
export function planBlasts(debris: Debris[]): Blast[] {
  const cells = new Map<string, { row: number; column: number; debris: Debris[] }>()
  for (const piece of debris) {
    const row = Math.floor((piece.top + piece.height / 2) / CELL.height)
    const column = Math.floor((piece.left + piece.width / 2) / CELL.width)
    const key = `${row},${column}`
    const cell = cells.get(key)
    if (cell) cell.debris.push(piece)
    else cells.set(key, { row, column, debris: [piece] })
  }
  return [...cells.values()]
    .sort((a, b) => a.row - b.row || a.column - b.column)
    .map((cell) => {
      const middle = (centre: (piece: Debris) => number) =>
        cell.debris.reduce((total, piece) => total + centre(piece), 0) / cell.debris.length
      return {
        x: middle(({ left, width }) => left + width / 2),
        y: middle(({ top, height }) => top + height / 2),
        debris: cell.debris,
      }
    })
}

const FIRST_BLAST_MS = 350
const BLAST_GAP_MS = 130
/** However full the page, the last explosion goes off by then. */
const MAX_CHAIN_MS = 1800
const FLY_MS = 650
const FALL_MS = 650
const REPAIR_GAP_MS = 60
const REPAIR_MS = 700

export type Timeline = { total: number; blastAt: number[]; repairAt: number[] }

/** When each explosion goes off and when its pieces start back. Repairs begin once the last has landed. */
export function planTimeline(blasts: number): Timeline {
  const gap = Math.min(BLAST_GAP_MS, MAX_CHAIN_MS / Math.max(blasts - 1, 1))
  const lastBlast = FIRST_BLAST_MS + gap * Math.max(blasts - 1, 0)
  const repairsStart = lastBlast + FLY_MS + FALL_MS
  const repairGap = Math.min(REPAIR_GAP_MS, gap)
  const order = Array.from({ length: blasts }, (_, index) => index)
  return {
    total: repairsStart + repairGap * Math.max(blasts - 1, 0) + REPAIR_MS,
    blastAt: order.map((index) => FIRST_BLAST_MS + gap * index),
    repairAt: order.map((index) => repairsStart + repairGap * index),
  }
}

const MIN_THROW = 90
const EXTRA_THROW = 230
/** Explosions kick upwards, since there is ground underneath. */
const KICK = 70
const DROP = 150
const MAX_SPIN = 420

/** One piece's trip: sits still, gets thrown away from the blast, falls a little, then flies home. */
export function shardFlight(
  piece: Debris,
  blast: Blast,
  blastAt: number,
  repairAt: number,
  total: number,
  rng: Rng
): Keyframe[] {
  const away = Math.atan2(
    piece.top + piece.height / 2 - blast.y,
    piece.left + piece.width / 2 - blast.x
  )
  const angle = away + (rng() - 0.5) * 1.6
  const distance = MIN_THROW + rng() * EXTRA_THROW
  const x = Math.cos(angle) * distance
  const y = Math.sin(angle) * distance - KICK
  const spin = (rng() - 0.5) * 2 * MAX_SPIN
  const fallen = `translate(${x * 1.25}px, ${y + DROP}px) rotate(${spin * 1.3}deg)`
  const home = 'translate(0px, 0px) rotate(0deg)'
  return [
    { transform: home, offset: 0 },
    { transform: home, offset: blastAt / total, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' },
    {
      transform: `translate(${x}px, ${y}px) rotate(${spin}deg)`,
      offset: (blastAt + FLY_MS) / total,
      easing: 'ease-in',
    },
    { transform: fallen, offset: (blastAt + FLY_MS + FALL_MS) / total },
    { transform: fallen, offset: repairAt / total, easing: 'cubic-bezier(0.6, 0, 0.2, 1)' },
    { transform: home, offset: (repairAt + REPAIR_MS) / total },
    { transform: home, offset: 1 },
  ]
}
