import { describe, expect, it } from 'vitest'
import { FaviconPlayer } from './favicon-player'
import {
  CHAR_MS,
  IDLE_ANIMATIONS,
  IDLE_REST_MS,
  idleWeight,
  ZZZ_FRAME_MS,
  zzzFrame,
  HOME_TAB_ICON,
} from './favicon-timeline'

/** Steps the player through every frame change from `from` until `until`, collecting what it drew. */
function run(player: FaviconPlayer, from: number, until: number) {
  const drawn: string[] = []
  let now = from
  while (now < until) {
    const { frame, nextChangeMs } = player.tick(now)
    if (drawn.at(-1) !== frame.text) drawn.push(frame.text)
    if (!Number.isFinite(nextChangeMs)) break
    now += nextChangeMs
  }
  return drawn
}

const motion = { motion: true, random: () => 0 }

describe('FaviconPlayer', () => {
  it('rests on the page path until the idle rest is over', () => {
    const player = new FaviconPlayer('~bb', 0, motion)
    expect(player.tick(0)).toEqual({ frame: { text: '~bb' }, nextChangeMs: IDLE_REST_MS })
    expect(player.tick(IDLE_REST_MS - 1).frame.text).toBe('~bb')
  })

  it('plays an idle animation, then rests again on the path', () => {
    const player = new FaviconPlayer('~bb', 0, motion)
    const first = player.tick(IDLE_REST_MS)
    expect(first.frame.glitch).toBeDefined()
    const drawn = run(player, IDLE_REST_MS, IDLE_REST_MS * 2)
    expect(drawn.at(-1)).toBe('~bb')
    expect(player.tick(IDLE_REST_MS * 2).frame).toEqual({ text: '~bb' })
  })

  it('never plays the same idle animation twice in a row', () => {
    // A random source stuck on the first option would pick the glitch every time without the rule.
    const player = new FaviconPlayer('~bb', 0, motion)
    expect(player.tick(IDLE_REST_MS).frame.glitch).toBeDefined()
    run(player, IDLE_REST_MS, IDLE_REST_MS * 1.5)
    const { nextChangeMs } = player.tick(IDLE_REST_MS * 1.5)
    const second = player.tick(IDLE_REST_MS * 1.5 + nextChangeMs).frame
    expect(second.glitch).toBeUndefined()
    expect(second.text).not.toBe('~bb')
  })

  it('picks the glitch twice as often as any other idle animation', () => {
    const [glitch, ...others] = IDLE_ANIMATIONS
    for (const other of others) expect(idleWeight(glitch)).toBe(2 * idleWeight(other))
    // Sweep the random source evenly: the glitch's share of first picks matches its weight.
    const samples = 1100
    let glitches = 0
    for (let i = 0; i < samples; i++) {
      const player = new FaviconPlayer('~bb', 0, {
        motion: true,
        random: () => (i + 0.5) / samples,
      })
      if (player.tick(IDLE_REST_MS).frame.glitch) glitches++
    }
    const total = IDLE_ANIMATIONS.reduce((sum, a) => sum + idleWeight(a), 0)
    expect(glitches / samples).toBeCloseTo(idleWeight(glitch) / total, 2)
  })

  it('types the new path on navigation, passing through an empty frame', () => {
    const player = new FaviconPlayer('~bb', 0, motion)
    player.navigate('~gs', 100)
    expect(run(player, 100, 100 + CHAR_MS * 10)).toEqual(['~b', '~', '', '~', '~g', '~gs'])
    expect(player.tick(100 + CHAR_MS * 10).frame).toEqual({ text: '~gs' })
  })

  it('shows the zzz loop while hidden and types the path back on return', () => {
    const player = new FaviconPlayer('~ex', 0, motion)
    player.hide(1000)
    expect(player.tick(1000).frame).toEqual(zzzFrame(0))
    expect(player.tick(1000 + ZZZ_FRAME_MS * 2.5)).toEqual({
      frame: zzzFrame(ZZZ_FRAME_MS * 2),
      nextChangeMs: ZZZ_FRAME_MS / 2,
    })
    player.show(5000)
    expect(run(player, 5000, 8000).slice(-3)).toEqual(['~', '~e', '~ex'])
  })

  it('ignores navigation to the path it already shows', () => {
    const player = new FaviconPlayer('~bb', 0, motion)
    player.navigate('~bb', 10)
    expect(player.tick(11)).toEqual({ frame: { text: '~bb' }, nextChangeMs: IDLE_REST_MS - 11 })
  })

  it('switches path instantly while hidden, without an animation', () => {
    const player = new FaviconPlayer('~bb', 0, motion)
    player.hide(0)
    player.navigate('~ct', 10)
    player.show(20)
    expect(run(player, 20, 3000).at(-1)).toBe('~ct')
  })

  it('under reduced motion, only swaps the path: no idle, no typing, no zzz', () => {
    const player = new FaviconPlayer('~bb', 0, { motion: false })
    expect(player.tick(IDLE_REST_MS * 5)).toEqual({
      frame: { text: '~bb' },
      nextChangeMs: Number.POSITIVE_INFINITY,
    })
    player.navigate('~gs', 10)
    expect(player.tick(11).frame).toEqual({ text: '~gs' })
    player.hide(20)
    expect(player.tick(21).frame).toEqual({ text: '~gs' })
  })
})

describe('FaviconPlayer.flip', () => {
  it('plays the switch while in front', () => {
    const player = new FaviconPlayer(HOME_TAB_ICON, 0, { motion: true })
    player.flip(true, 0)
    const ticks = Array.from({ length: 40 }, (_, i) => player.tick(i * 50).frame)
    expect(ticks.some((frame) => frame.toggle)).toBe(true)
  })

  it('ignores a flip while the tab is in the background or under reduced motion', () => {
    const away = new FaviconPlayer(HOME_TAB_ICON, 0, { motion: true })
    away.hide(0)
    away.flip(true, 0)
    away.show(10)
    const still = new FaviconPlayer(HOME_TAB_ICON, 0, { motion: false })
    still.flip(true, 0)
    for (const player of [away, still]) {
      const ticks = Array.from({ length: 40 }, (_, i) => player.tick(10 + i * 50).frame)
      expect(ticks.some((frame) => frame.toggle)).toBe(false)
    }
  })
})
