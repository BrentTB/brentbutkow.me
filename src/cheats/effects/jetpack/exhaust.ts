import type { Rng } from '../../../utils/rng'

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number }

/** A fixed set of sparks, reused oldest first, so a long flight never allocates. */
export type Exhaust = { sparks: Spark[]; next: number; owed: number }

const CAPACITY = 160
const SPARKS_PER_SECOND = 170
const SPEED = 330
const SPREAD = 80
const MIN_LIFE = 0.3
const EXTRA_LIFE = 0.35
/** Sparks slow down and then rise, the way smoke does. */
const AIR_DRAG = 3.2
const LIFT = 140

export const createExhaust = (): Exhaust => ({
  sparks: Array.from({ length: CAPACITY }, () => ({ x: 0, y: 0, vx: 0, vy: 0, age: 1, life: 0 })),
  next: 0,
  owed: 0,
})

/**
 * Sprays sparks from the nozzle, pointing away from the way the jetpack leans. They are spread along
 * the nozzle's path since the last frame, so a fast flight leaves a line and not a row of clumps.
 */
export function burn(
  exhaust: Exhaust,
  fromX: number,
  fromY: number,
  x: number,
  y: number,
  tilt: number,
  thrust: number,
  dt: number,
  rng: Rng
) {
  exhaust.owed += SPARKS_PER_SECOND * thrust * dt
  const count = Math.floor(exhaust.owed)
  exhaust.owed -= count
  for (let i = 1; i <= count; i++) {
    const spark = exhaust.sparks[exhaust.next]
    exhaust.next = (exhaust.next + 1) % exhaust.sparks.length
    const speed = SPEED * (0.4 + thrust * 0.6)
    spark.x = fromX + (x - fromX) * (i / count)
    spark.y = fromY + (y - fromY) * (i / count)
    spark.vx = -Math.sin(tilt) * speed + (rng() - 0.5) * SPREAD
    spark.vy = Math.cos(tilt) * speed + (rng() - 0.5) * SPREAD
    spark.age = 0
    spark.life = MIN_LIFE + rng() * EXTRA_LIFE
  }
}

export function stepExhaust(exhaust: Exhaust, dt: number) {
  const slow = Math.exp(-AIR_DRAG * dt)
  for (const spark of exhaust.sparks) {
    if (spark.age >= spark.life) continue
    spark.age += dt
    spark.vx *= slow
    spark.vy = spark.vy * slow - LIFT * dt
    spark.x += spark.vx * dt
    spark.y += spark.vy * dt
  }
}
