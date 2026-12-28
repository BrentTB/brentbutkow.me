import type { Rng } from '../../../utils/rng'
import './bubble-cars.module.scss'

/** Marks an element that is in the air. The stylesheet reads its value. */
export const BUBBLE_ATTRIBUTE = 'data-bubble'

const RISE_MS = 2400
const HANG_MS = 600
const DROP_MS = 420
const BOUNCE_MS = 380
export const FLOAT_MS = RISE_MS + HANG_MS + DROP_MS + BOUNCE_MS

const MAX_RISE = 160
const MIN_RISE = 12
/** How close to the top of the window it may drift, so a menu button never leaves the screen. */
const TOP_GAP = 12
const MAX_SWAY = 16
const MAX_TILT = 6
/** Anything covering more of the window than this is a part of the layout, not a thing. */
const MAX_SCREEN_SHARE = 0.35

const CONTROLS = 'a, button, summary, [role="button"]'
/** Fields you type in have to hold still, and a canvas is usually a game. */
const GROUNDED = 'input, textarea, select, [contenteditable="true"], canvas, video, iframe'

type Floatable = HTMLElement | SVGSVGElement

const isFloatable = (element: Element | null): element is Floatable =>
  element instanceof HTMLElement || element instanceof SVGSVGElement

function isSmallEnough(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect()
  return width * height <= window.innerWidth * window.innerHeight * MAX_SCREEN_SHARE
}

/** A link that wraps over two lines can't become one box without moving the text around it. */
const isWrappedInline = (element: Element): boolean =>
  getComputedStyle(element).display === 'inline' && element.getClientRects().length > 1

/** What floats when `target` is clicked: the link or button it belongs to, or else the thing itself. */
export function bubbleFor(target: EventTarget | null): Floatable | null {
  if (!(target instanceof Element) || target.closest(`[${BUBBLE_ATTRIBUTE}]`)) return null
  let element: Element | null = target.closest(CONTROLS) ?? target.closest('svg') ?? target
  while (element && isWrappedInline(element)) element = element.parentElement
  if (!isFloatable(element) || element.matches('html, body, main')) return null
  if (element.matches(GROUNDED) || element.querySelector(GROUNDED)) return null
  return isSmallEnough(element) ? element : null
}

/**
 * Whether a drag that starts on `target` would swallow a click that should float something. Fields and
 * things built to be dragged keep theirs.
 */
export function dragEatsClick(target: EventTarget | null): boolean {
  // Dragging selected text starts on the text node.
  const element = target instanceof Text ? target.parentElement : target
  return element instanceof Element && !element.closest(`${GROUNDED}, [draggable="true"]`)
}

/** Up like a balloon, a pause at the top, then down with a bounce. */
export function balloonFlight(top: number, rng: Rng): Keyframe[] {
  const rise = Math.min(MAX_RISE, Math.max(MIN_RISE, top - TOP_GAP))
  const side = rng() < 0.5 ? -1 : 1
  const sway = side * MAX_SWAY * (0.5 + rng() * 0.5)
  const tilt = side * MAX_TILT * (0.5 + rng() * 0.5)
  const at = (ms: number) => ms / FLOAT_MS
  const landed = RISE_MS + HANG_MS + DROP_MS
  return [
    { translate: '0px 0px', rotate: '0deg', offset: 0, easing: 'ease-in' },
    {
      translate: `${sway}px ${-rise * 0.4}px`,
      rotate: `${tilt}deg`,
      offset: at(RISE_MS * 0.5),
      easing: 'ease-out',
    },
    {
      translate: `${-sway}px ${-rise}px`,
      rotate: `${-tilt}deg`,
      offset: at(RISE_MS),
      easing: 'ease-in-out',
    },
    {
      translate: `${-sway * 0.6}px ${-rise * 0.97}px`,
      rotate: `${-tilt * 0.4}deg`,
      offset: at(RISE_MS + HANG_MS),
      easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)',
    },
    { translate: '0px 0px', rotate: '0deg', offset: at(landed), easing: 'ease-out' },
    {
      translate: `0px ${-rise * 0.08}px`,
      rotate: `${tilt * 0.2}deg`,
      offset: at(landed + BOUNCE_MS / 2),
      easing: 'ease-in',
    },
    { translate: '0px 0px', rotate: '0deg', offset: 1 },
  ]
}

/** Reduced motion: it fades and comes back without leaving its place. */
const STILL_FLIGHT: Keyframe[] = [
  { opacity: 1 },
  { opacity: 0.35, offset: 0.2 },
  { opacity: 0.35, offset: 0.8 },
  { opacity: 1 },
]

/** Moves the real element, so it keeps working as a link or button in the air. */
export function floatAway(element: Floatable, still: boolean) {
  const { display, position } = getComputedStyle(element)
  const marks: string[] = []
  if (display === 'inline') marks.push('inline')
  if (position === 'static') marks.push('static')
  element.setAttribute(BUBBLE_ATTRIBUTE, marks.join(' '))
  const { top } = element.getBoundingClientRect()
  const animation = element.animate(still ? STILL_FLIGHT : balloonFlight(top, Math.random), {
    duration: FLOAT_MS,
  })
  const settle = () => element.removeAttribute(BUBBLE_ATTRIBUTE)
  animation.onfinish = settle
  animation.oncancel = settle
}
