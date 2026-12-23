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

/** What a browser computes for no colour at all. */
export const TRANSPARENT = 'rgba(0, 0, 0, 0)'

/** Every piece is its own moving layer, so a wall of text breaks into longer runs instead of more pieces. */
const MAX_LETTERS = 120
export const MAX_WORDS = 180

const isOnScreen = ({ left, top, right, bottom, width, height }: DOMRect): boolean =>
  // Text for screen readers only is squeezed into a single pixel.
  width > 1 &&
  height > 1 &&
  right > 0 &&
  bottom > 0 &&
  left < window.innerWidth &&
  top < window.innerHeight

/** Whether the element can be seen at its middle, and isn't scrolled out of a box or behind something. */
function isUncovered(element: Element, rect: DOMRect): boolean {
  if (typeof document.elementFromPoint !== 'function') return true
  const x = (Math.max(rect.left, 0) + Math.min(rect.right, window.innerWidth)) / 2
  const y = (Math.max(rect.top, 0) + Math.min(rect.bottom, window.innerHeight)) / 2
  const hit = document.elementFromPoint(x, y)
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

/** Splits a text node wherever `pattern` matches, then joins neighbours on a line `perPiece` at a time. */
function breakText(node: Text, source: Element, pattern: RegExp, perPiece: number): Debris[] {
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
    if (isOnScreen(rect)) pieces.push(pieceOf(source, node.data.slice(start, end), rect))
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

const countMatches = (nodes: { node: Text }[], pattern: RegExp): number =>
  nodes.reduce((total, { node }) => total + (node.data.match(pattern)?.length ?? 0), 0)

/**
 * Everything on screen inside `root` that can be blown up: headings by the letter, other text by the
 * word, and chips, buttons and pictures whole.
 */
export function findDebris(root: Element): Debris[] {
  const debris: Debris[] = []
  const headings: { node: Text; source: Element }[] = []
  const words: { node: Text; source: Element }[] = []

  const visit = (element: Element) => {
    if (element.matches(SKIPPED)) return
    const style = getComputedStyle(element)
    if (style.visibility === 'hidden' || style.opacity === '0') return
    const rect = element.getBoundingClientRect()
    const onScreen = isOnScreen(rect)
    if (onScreen && (element.matches(WHOLE) || isChip(element, rect))) {
      if (isUncovered(element, rect)) debris.push(pieceOf(element, null, rect))
      return
    }
    const texts = onScreen ? ownText(element) : []
    if (texts.length > 0 && isUncovered(element, rect)) {
      const group = element.closest(HEADINGS) ? headings : words
      for (const node of texts) group.push({ node, source: element })
    }
    for (const child of element.children) visit(child)
  }
  visit(root)

  const lettersPerPiece = Math.ceil(countMatches(headings, LETTERS) / MAX_LETTERS)
  const wordsPerPiece = Math.ceil(countMatches(words, WORDS) / MAX_WORDS)
  for (const { node, source } of headings) {
    debris.push(...breakText(node, source, LETTERS, lettersPerPiece))
  }
  for (const { node, source } of words) {
    debris.push(...breakText(node, source, WORDS, wordsPerPiece))
  }
  return debris
}
