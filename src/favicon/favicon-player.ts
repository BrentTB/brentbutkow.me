// Decides what the favicon shows at any moment: the page path at rest, an idle animation every so
// often, a typed path change on navigation, and the zzz loop while the tab is in the background.
// Time and randomness come in as arguments, so tests can drive it without timers or a DOM.

import {
  compile,
  IDLE_ANIMATIONS,
  IDLE_REST_MS,
  idleSteps,
  idleWeight,
  navigateSteps,
  returnSteps,
  toggleSteps,
  zzzFrame,
  ZZZ_FRAME_MS,
  type Frame,
  type IdleAnimation,
  type Keyframe,
} from './favicon-timeline'

type Playing = { keyframes: Keyframe[]; end: string; startedAt: number }

export type FaviconPlayerOptions = {
  /** False under prefers-reduced-motion: the icon still shows each page's path, with no animation. */
  motion: boolean
  /** Returns a number in [0, 1), for picking the next idle animation. */
  random?: () => number
  /** No animation frame is shorter than this, for browsers that skip fast icon changes. */
  minFrameMs?: number
}

/** What to draw now, and how long until the drawing next changes (Infinity: not until an event). */
export type FaviconTick = { frame: Frame; nextChangeMs: number }

export class FaviconPlayer {
  private path: string
  private shown: string
  private playing: Playing | null = null
  private idleAt: number
  private awaySince: number | null = null
  private lastIdle: IdleAnimation | null = null
  private readonly motion: boolean
  private readonly random: () => number
  private readonly minFrameMs: number

  constructor(
    path: string,
    now: number,
    { motion, random = Math.random, minFrameMs = 0 }: FaviconPlayerOptions
  ) {
    this.path = path
    this.shown = path
    this.motion = motion
    this.random = random
    this.minFrameMs = minFrameMs
    this.idleAt = now + IDLE_REST_MS
  }

  navigate(path: string, now: number) {
    if (path === this.path) return
    this.path = path
    if (!this.motion || this.awaySince !== null) {
      this.playing = null
      this.shown = path
      return
    }
    this.play(compile(navigateSteps(path), this.shown, this.minFrameMs), now)
  }

  /** Plays the mode switch flipping on or off, then returns to the path. */
  flip(on: boolean, now: number) {
    if (!this.motion || this.awaySince !== null) return
    this.play(compile(toggleSteps(on, this.path), this.shown, this.minFrameMs), now)
  }

  hide(now: number) {
    if (!this.motion) return
    this.awaySince = now
    this.playing = null
  }

  show(now: number) {
    if (this.awaySince === null) return
    const away = zzzFrame(now - this.awaySince).text
    this.awaySince = null
    this.play(compile(returnSteps(this.path), away, this.minFrameMs), now)
  }

  tick(now: number): FaviconTick {
    if (this.awaySince !== null) {
      const awayMs = now - this.awaySince
      return { frame: zzzFrame(awayMs), nextChangeMs: ZZZ_FRAME_MS - (awayMs % ZZZ_FRAME_MS) }
    }
    if (this.playing) {
      let elapsed = now - this.playing.startedAt
      for (const keyframe of this.playing.keyframes) {
        if (elapsed < keyframe.ms) {
          this.shown = keyframe.frame.text
          return { frame: keyframe.frame, nextChangeMs: keyframe.ms - elapsed }
        }
        elapsed -= keyframe.ms
      }
      this.shown = this.playing.end
      this.playing = null
      this.idleAt = now + IDLE_REST_MS
    }
    if (this.motion && now >= this.idleAt) {
      const steps = idleSteps(this.pickIdle(), this.path)
      this.play(compile(steps, this.shown, this.minFrameMs), now)
      return this.tick(now)
    }
    return {
      frame: { text: this.shown },
      nextChangeMs: this.motion ? this.idleAt - now : Number.POSITIVE_INFINITY,
    }
  }

  private play({ keyframes, end }: { keyframes: Keyframe[]; end: string }, now: number) {
    this.playing = { keyframes, end, startedAt: now }
  }

  /** A random idle animation, picked by weight, never the same one twice in a row. */
  private pickIdle(): IdleAnimation {
    const options = IDLE_ANIMATIONS.filter((a) => a !== this.lastIdle)
    const total = options.reduce((sum, a) => sum + idleWeight(a), 0)
    let left = this.random() * total
    const pick = options.find((a) => (left -= idleWeight(a)) < 0) ?? options[options.length - 1]
    this.lastIdle = pick
    return pick
  }
}
