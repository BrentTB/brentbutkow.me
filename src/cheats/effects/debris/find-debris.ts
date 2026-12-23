export type Debris = {
  /** The element on the page that goes missing while this is in the air. */
  source: Element
  /** Viewport coordinates. */
  left: number
  top: number
  width: number
  height: number
  /** The letters or word this is, or null when `source` flies whole. */
  text: string | null
}

const HEADINGS = 'h1, h2, h3'
/** Always one piece, whatever is inside. */
const WHOLE = 'svg, img, button'
/** Things that would lose what they are doing, or can't be copied. */
const SKIPPED = 'canvas, video, iframe, input, textarea, select, script, style'
/** Bigger than this, a filled or bordered box is a panel rather than a chip or a button. */
const CHIP = { width: 320, height: 64 } as const

/** Boxes that hide what doesn't fit in them. */
const CLIPPING = /auto|scroll|hidden|clip/

/** What a browser computes for no colour at all. */
export const TRANSPARENT = 'rgba(0, 0, 0, 0)'

/** Every piece is its own moving layer, so a wall of text breaks into longer runs instead of more pieces. */
const MAX_LETTERS = 120
export const MAX_WORDS = 180

type Box = { left: number; top: number; right: number; bottom: number }

const screenBox = (): Box => ({
  left: 0,
  top: 0,
  right: window.innerWidth,
  bottom: window.innerHeight,
})

const overlap = (a: Box, b: Box): Box => ({
  left: Math.max(a.left, b.left),
  top: Math.max(a.top, b.top),
  right: Math.min(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
})

// Text for screen readers only is squeezed into a single pixel.
const isVisible = ({ left, top, right, bottom }: Box): boolean =>
  right - left > 1 && bottom - top > 1

/** How much of a piece has to show inside a scrolling box. Letters are a little taller than their line. */
const SHOWING = 0.75

/** Whether a piece shows well enough in `clip` that its copy won't stick out of the box it came from. */
function isShowing(rect: DOMRect, clip: Box): boolean {
  const seen = overlap(rect, clip)
  return (
    isVisible(seen) &&
    seen.bottom - seen.top >= rect.height * SHOWING &&
    seen.right - seen.left >= rect.width * SHOWING
  )
}

/** Whether the element can be seen at the middle of the part that shows, and isn't behind something. */
function isUncovered(element: Element, seen: Box): boolean {
  if (typeof document.elementFromPoint !== 'function') return true
  const hit = document.elementFromPoint((seen.left + seen.right) / 2, (seen.top + seen.bottom) / 2)
  return hit !== null && (hit.contains(element) || element.contains(hit))
}

const ownText = (element: Element): Text[] =>
  [...element.childNodes].filter(
    (node): node is Text => node instanceof Text && node.data.trim() !== ''
  )

function isChip(element: Element, { width, height }: DOMRect): boolean {
  if (width > CHIP.width || height > CHIP.height || !element.textContent?.trim()) return false
  const { backgroundColor, borderTopWidth, borderLeftWidth } = getComputedStyle(element)
  return (
    (backgroundColor !== '' && backgroundColor !== TRANSPARENT) ||
    (parseFloat(borderTopWidth) > 0 && parseFloat(borderLeftWidth) > 0)
  )
}

const pieceOf = (source: Element, text: string | null, rect: DOMRect): Debris => ({
  source,
  text,
  left: rect.left,
  top: rect.top,
  width: rect.width,
  height: rect.height,
})

/** A text node, the element it belongs to, and the box it shows through. */
type Lettering = { node: Text; source: Element; clip: Box | null }

/** Splits a text node wherever `pattern` matches, then joins neighbours on a line `perPiece` at a time. */
function breakText({ node, source, clip }: Lettering, pattern: RegExp, perPiece: number): Debris[] {
  const pieces: Debris[] = []
  const range = document.createRange()
  let start = 0
  let end = 0
  let joined = 0
  let line = 0
  const flush = () => {
    if (joined === 0) return
    range.setStart(node, start)
    range.setEnd(node, end)
    const rect = range.getBoundingClientRect()
    if (isVisible(overlap(rect, screenBox())) && (!clip || isShowing(rect, clip)))
      pieces.push(pieceOf(source, node.data.slice(start, end), rect))
    joined = 0
  }
  for (const match of node.data.matchAll(pattern)) {
    range.setStart(node, match.index)
    range.setEnd(node, match.index + match[0].length)
    const { top } = range.getBoundingClientRect()
    if (joined === perPiece || (joined > 0 && Math.abs(top - line) > 2)) flush()
    if (joined === 0) {
      start = match.index
      line = top
    }
    end = match.index + match[0].length
    joined++
  }
  flush()
  return pieces
}

const LETTERS = /\S/gu
const WORDS = /\S+/g

const countMatches = (nodes: Lettering[], pattern: RegExp): number =>
  nodes.reduce((total, { node }) => total + (node.data.match(pattern)?.length ?? 0), 0)

/**
 * Everything on screen inside `root` that a cheat can throw about: headings by the letter, other text by the
 * word, and chips, buttons and pictures whole.
 */
export function findDebris(root: Element): Debris[] {
  const debris: Debris[] = []
  const screen = screenBox()
  const headings: Lettering[] = []
  const words: Lettering[] = []

  // `clip` is what shows of the scrolling boxes around the element, or null outside of any.
  const visit = (element: Element, clip: Box | null) => {
    if (element.matches(SKIPPED)) return
    const style = getComputedStyle(element)
    if (style.visibility === 'hidden' || style.opacity === '0') return
    const rect = element.getBoundingClientRect()
    const seen = overlap(rect, clip ? overlap(clip, screen) : screen)
    const onScreen = isVisible(seen)
    if (onScreen && (element.matches(WHOLE) || isChip(element, rect))) {
      if ((!clip || isShowing(rect, clip)) && isUncovered(element, seen)) {
        debris.push(pieceOf(element, null, rect))
      }
      return
    }
    const inner = CLIPPING.test(style.overflow) ? overlap(rect, clip ?? rect) : clip
    const texts = onScreen ? ownText(element) : []
    if (texts.length > 0 && isUncovered(element, seen)) {
      const group = element.closest(HEADINGS) ? headings : words
      for (const node of texts) group.push({ node, source: element, clip: inner })
    }
    for (const child of element.children) visit(child, inner)
  }
  visit(root, null)

  const lettersPerPiece = Math.ceil(countMatches(headings, LETTERS) / MAX_LETTERS)
  const wordsPerPiece = Math.ceil(countMatches(words, WORDS) / MAX_WORDS)
  for (const lettering of headings) {
    debris.push(...breakText(lettering, LETTERS, lettersPerPiece))
  }
  for (const lettering of words) {
    debris.push(...breakText(lettering, WORDS, wordsPerPiece))
  }
  return debris
}
