import { Blast, planBlasts, planTimeline, shardFlight } from './blasts'
import { findDebris } from '../debris/find-debris'
import { createLayer, createShard, playOver, sourcesOf } from '../debris/overlay'
import styles from './big-bang.module.scss'

const FIREBALL_MS = 620
const FADE_MS = 1600

function addFireball(layer: Element, { x, y }: Blast, delay: number): Animation[] {
  return [
    { className: styles.fireball, from: 0.2, to: 1.25, opacity: 1 },
    { className: styles.ring, from: 0.3, to: 2.1, opacity: 0.7 },
  ].map(({ className, from, to, opacity }) => {
    const part = document.createElement('div')
    part.className = className
    part.style.left = `${x + window.scrollX}px`
    part.style.top = `${y + window.scrollY}px`
    layer.append(part)
    return part.animate(
      [
        { transform: `scale(${from})`, opacity },
        { opacity, offset: 0.3 },
        { transform: `scale(${to})`, opacity: 0 },
      ],
      { duration: FIREBALL_MS, delay, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' }
    )
  })
}

/** Reduced motion: each part of the page fades out and back in turn, and nothing moves. */
function fadeInTurn(blasts: Blast[]): Animation[] {
  const { blastAt } = planTimeline(blasts.length)
  const faded = new Set<Element>()
  return blasts.flatMap(({ debris }, index) =>
    sourcesOf(debris)
      .filter((source) => !faded.has(source))
      .map((source) => {
        faded.add(source)
        return source.animate([{ opacity: 1 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], {
          duration: FADE_MS,
          delay: blastAt[index],
        })
      })
  )
}

/**
 * Blows up everything on screen inside `root`, one patch at a time, then puts it back. The debris is
 * copies: the real page only turns see-through, so links still work and React never notices. With
 * `still` set (reduced motion) it fades instead. Returns a function that ends it early.
 */
export function detonate(root: Element, still: boolean): () => void {
  const debris = findDebris(root)
  if (debris.length === 0) return () => {}
  const blasts = planBlasts(debris)
  if (still) {
    const fades = fadeInTurn(blasts)
    return () => fades.forEach((fade) => fade.cancel())
  }

  const { total, blastAt, repairAt } = planTimeline(blasts.length)
  const layer = createLayer()
  const animations: Animation[] = []
  const flights: { shard: Element; keyframes: Keyframe[] }[] = []
  blasts.forEach((blast, index) => {
    animations.push(...addFireball(layer, blast, blastAt[index]))
    for (const piece of blast.debris) {
      const shard = createShard(piece)
      layer.append(shard)
      flights.push({
        shard,
        keyframes: shardFlight(piece, blast, blastAt[index], repairAt[index], total, Math.random),
      })
    }
  })
  document.body.append(layer)
  for (const { shard, keyframes } of flights) {
    animations.push(shard.animate(keyframes, { duration: total }))
  }
  return playOver(layer, sourcesOf(debris), animations, total)
}
