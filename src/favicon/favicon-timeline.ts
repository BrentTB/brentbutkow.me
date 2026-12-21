// The animated favicon as data: what the tab icon shows, frame by frame, with no canvas or DOM.
// Every animation is a list of steps compiled into keyframes, so the player only has to look up
// which keyframe a moment in time falls on, and tests can read the exact sequence a visitor sees.

import { matchPath } from 'react-router-dom'
import { routePaths } from '../routes/routes.paths'
import { routesMeta } from '../routes/routes.meta'

/** The path shown on the home page, and the frame the static icon files are drawn from. */
export const HOME_TAB_ICON = routesMeta[routePaths.home].tabIcon
/** The icon is a row of this many character slots. */
export const TAB_ICON_SLOTS = 3

export const FPS = 15
/** Firefox loads a changed tab icon only after this delay, so a shorter frame may never show. */
export const FIREFOX_ICON_DELAY_MS = 100
/** Time between typed or deleted characters, long enough for Firefox to show each one. */
export const CHAR_MS = 150
/**
 * Chrome shows only every other tab icon change when they come 200 ms or less apart (measured: 225 ms
 * and up all show), so in Chrome every frame lasts at least this long.
 */
export const CHROME_MIN_FRAME_MS = 250
const GLITCH_MS = 2000
/** Rest between idle animations while the tab is in front. */
export const IDLE_REST_MS = 8000
/** Pause before the path types back in after the visitor returns to the tab. */
const RETURN_PAUSE_MS = 250

/** A toggle switch drawn in place of text: `knob` runs 0 (off, left) to 1 (on, right). */
type Toggle = { knob: number }

/** The RGB-split glitch at one moment: `t` runs 0→1 over the glitch, `amp` fades it out near the end. */
type Glitch = { t: number; seed: number; amp: number }

/**
 * One drawn state of the icon. `text` holds up to three slots; a space is an empty slot. Text with line
 * breaks is a 3×3 grid of smaller characters. `yoffs` lifts or drops each slot, as a fraction of the
 * character size (negative is up).
 */
export type Frame = {
  text: string
  cursor?: boolean
  yoffs?: readonly number[]
  glitch?: Glitch
  toggle?: Toggle
}

export type Keyframe = { frame: Frame; ms: number }

const StepKind = { type: 'type', show: 'show', glitch: 'glitch' } as const
type Step =
  | { kind: typeof StepKind.type; to: string }
  | { kind: typeof StepKind.show; frame: Frame; ms: number }
  | { kind: typeof StepKind.glitch }

/** Deletes everything on screen down to an empty frame, then types `to` one character at a time. */
const typeTo = (to: string): Step => ({ kind: StepKind.type, to })
const show = (text: string, ms: number, yoffs?: readonly number[]): Step => ({
  kind: StepKind.show,
  frame: yoffs ? { text, yoffs } : { text },
  ms,
})
const shows = (texts: readonly string[], ms: number): Step[] => texts.map((text) => show(text, ms))
const glitch = (): Step => ({ kind: StepKind.glitch })
const toggle = (knob: number, ms: number): Step => ({
  kind: StepKind.show,
  frame: { text: '', toggle: { knob } },
  ms,
})
const times = (steps: Step[], n: number): Step[] => Array.from({ length: n }, () => steps).flat()

/**
 * Compiles steps into keyframes, starting from whatever `from` currently shows. No keyframe is shorter
 * than `minFrameMs`: typed and shown frames stretch, and the glitch keeps its length with fewer frames.
 */
export function compile(
  steps: readonly Step[],
  from: string,
  minFrameMs = 0
): { keyframes: Keyframe[]; end: string } {
  const keyframes: Keyframe[] = []
  const charMs = Math.max(CHAR_MS, minFrameMs)
  let current = from
  for (const step of steps) {
    if (step.kind === StepKind.type) {
      for (let n = current.length - 1; n >= 0; n--) {
        keyframes.push({ frame: { text: current.slice(0, n), cursor: true }, ms: charMs })
      }
      for (let n = 1; n <= step.to.length; n++) {
        // A full row leaves no slot for the cursor, which would only show as a clipped dot.
        const cursor = n < TAB_ICON_SLOTS
        keyframes.push({ frame: { text: step.to.slice(0, n), cursor }, ms: charMs })
      }
      current = step.to
    } else if (step.kind === StepKind.show) {
      keyframes.push({ frame: step.frame, ms: Math.max(step.ms, minFrameMs) })
      current = step.frame.text
    } else {
      const count = Math.min(
        Math.round((GLITCH_MS * FPS) / 1000),
        Math.floor(GLITCH_MS / minFrameMs)
      )
      for (let i = 0; i < count; i++) {
        const t = i / count
        // The last few frames are the clean text again, so the glitch settles rather than cuts.
        const frame: Frame =
          t >= 0.92 || i === count - 1
            ? { text: current }
            : { text: current, glitch: { t, seed: i, amp: 1 - clamp01((t - 0.6) / 0.32) } }
        // Whole milliseconds that still sum to GLITCH_MS, so frame boundaries never drift.
        const ms = Math.round(((i + 1) * GLITCH_MS) / count) - Math.round((i * GLITCH_MS) / count)
        keyframes.push({ frame, ms })
      }
    }
  }
  return { keyframes, end: current }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** Slides a three-slot window across `text`: it enters from the right and leaves off the left. */
function scrollThrough(text: string, ms: number): Step[] {
  const padded = `${' '.repeat(TAB_ICON_SLOTS)}${text}${' '.repeat(TAB_ICON_SLOTS)}`
  const windows: string[] = []
  for (let i = 1; i < padded.length - TAB_ICON_SLOTS; i++) {
    windows.push(padded.slice(i, i + TAB_ICON_SLOTS))
  }
  return shows(windows, ms)
}

const BALL_GROUND = 0.24
/** A ball `o` in slot `col`, `y` above (negative) or on the ground. */
const ball = (col: number, y: number, ms: number): Step =>
  show(`${' '.repeat(col)}o`, ms, [...Array<number>(col).fill(0), y])

const IdleAnimation = {
  glitch: 'glitch',
  cheerUp: 'cheerUp',
  shock: 'shock',
  blink: 'blink',
  name: 'name',
  chevrons: 'chevrons',
  spinner: 'spinner',
  chomp: 'chomp',
  explosion: 'explosion',
  ball: 'ball',
} as const
export type IdleAnimation = (typeof IdleAnimation)[keyof typeof IdleAnimation]

/** Each idle animation. All but the glitch clear the path, so `idleSteps` types it back in after them. */
const IDLE_STEPS: Record<IdleAnimation, () => Step[]> = {
  [IdleAnimation.glitch]: () => [glitch()],
  [IdleAnimation.cheerUp]: () => [typeTo(':('), show(':(', 900), show(':|', 350), show(':)', 900)],
  [IdleAnimation.shock]: () => [
    typeTo(':|'),
    show(':|', 600),
    show(':o', 200),
    show(':O', 1000),
    show(':o', 200),
    show(':|', 500),
  ],
  [IdleAnimation.blink]: () => [
    typeTo('o_o'),
    show('o_o', 800),
    show('-_-', 130),
    show('o_o', 350),
    show('-_-', 130),
    show('o_o', 900),
  ],
  [IdleAnimation.name]: () => [typeTo(''), ...scrollThrough('Brent Butkow', 210), show('', 150)],
  [IdleAnimation.chevrons]: () => [
    typeTo(''),
    ...times(shows(['>', '>>', '>>>', ' >>', '  >', ''], 120), 3),
  ],
  [IdleAnimation.spinner]: () => [
    typeTo(''),
    ...times(shows(['[|]', '[/]', '[-]', '[\\]'], 110), 4),
    show('[✓]', 900),
  ],
  [IdleAnimation.chomp]: () => [
    typeTo('...'),
    show('...', 400),
    ...shows(['<..', '-..', ' <.', ' -.', '  <', '  -'], 150),
    show('  <', 250),
    show('', 150),
  ],
  [IdleAnimation.explosion]: () => [
    typeTo(''),
    show('', 250),
    show('\n . \n', 260),
    show('\n * \n', 140),
    show(' | \n-*-\n | ', 110),
    show('\\|/\n-*-\n/|\\', 220),
    show('\\ /\n * \n/ \\', 140),
    show('\\ /\n   \n/ \\', 140),
    show('. .\n   \n. .', 200),
    show('', 300),
  ],
  [IdleAnimation.ball]: () => [
    typeTo(''),
    ball(0, -0.36, 110),
    ball(0, -0.05, 70),
    ball(0, BALL_GROUND, 120),
    ball(1, -0.3, 230),
    ball(2, BALL_GROUND, 110),
    ball(2, 0.02, 150),
    ball(2, BALL_GROUND, 90),
    ball(2, 0.15, 90),
    ball(2, BALL_GROUND, 600),
    show('', 300),
  ],
}

export const IDLE_ANIMATIONS = Object.values(IdleAnimation)

/** How often an idle animation comes up, relative to the others. */
const IDLE_WEIGHTS: Partial<Record<IdleAnimation, number>> = { [IdleAnimation.glitch]: 2 }
export const idleWeight = (animation: IdleAnimation) => IDLE_WEIGHTS[animation] ?? 1

export function idleSteps(animation: IdleAnimation, path: string): Step[] {
  const steps = IDLE_STEPS[animation]()
  return animation === IdleAnimation.glitch ? steps : [...steps, typeTo(path)]
}

export function navigateSteps(path: string): Step[] {
  return [typeTo(path)]
}

/** Knob positions between the two ends as the switch slides. */
const TOGGLE_SLIDE = [0.35, 0.7]

/**
 * The Professional/Fun flip: the path clears, a switch appears in its old position and slides to the
 * new one, then the path types back in.
 */
export function toggleSteps(on: boolean, path: string): Step[] {
  const at = (knob: number) => (on ? knob : 1 - knob)
  return [
    typeTo(''),
    toggle(at(0), 300),
    ...TOGGLE_SLIDE.map((knob) => toggle(at(knob), 120)),
    toggle(at(1), 900),
    show('', 150),
    typeTo(path),
  ]
}

export function returnSteps(path: string): Step[] {
  return [show('', RETURN_PAUSE_MS), typeTo(path)]
}

/**
 * The away-from-tab loop: each z enters at the top, goes down, up and down again, then leaves as the
 * next z enters, so every slot always holds a z. Each slot runs one frame behind the slot to its left.
 * Height levels run 0 (top) to `levels - 1`. Returned as one string per frame, a digit per slot.
 * The loop starts on the even diagonal (`210`), with the right z just entering at the top.
 */
export function zzzWave(levels: number): string[] {
  const down = Array.from({ length: levels }, (_, i) => i)
  const path = [...down, ...down.slice(0, -1).reverse(), ...down.slice(1)]
  return path.map((_, f) =>
    Array.from({ length: TAB_ICON_SLOTS }, (_, slot) =>
      String(path[(f + TAB_ICON_SLOTS - 1 - slot) % path.length])
    ).join('')
  )
}

const ZZZ_LEVELS = 4
const ZZZ_FRAMES = zzzWave(ZZZ_LEVELS)
/** One away frame per second: background tabs only get a timer about once a second anyway. */
export const ZZZ_FRAME_MS = 1000
const ZZZ_SPREAD = 0.66

/** The away frame for a tab that has been hidden for `awayMs`. */
export function zzzFrame(awayMs: number): Frame {
  const code = ZZZ_FRAMES[Math.floor(awayMs / ZZZ_FRAME_MS) % ZZZ_FRAMES.length]
  return {
    text: 'z'.repeat(TAB_ICON_SLOTS),
    yoffs: [...code].map((s) => (Number(s) / (ZZZ_LEVELS - 1) - 0.5) * ZZZ_SPREAD),
  }
}

/** The tab icon path for a URL path: the matching route's `tabIcon`, or the 404 page's. */
export function tabIconFor(pathname: string): string {
  const match = Object.entries(routesMeta).find(
    ([path]) => path !== routePaths.notFound && matchPath(path, pathname)
  )
  return (match?.[1] ?? routesMeta[routePaths.notFound]).tabIcon
}
