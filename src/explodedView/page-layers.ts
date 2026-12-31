import { findDebris } from '../cheats/effects/debris/find-debris'
import { createShard } from '../cheats/effects/debris/overlay'

type Box = { left: number; top: number; width: number; height: number; tag: string }

/** Everything on screen that is equally deep in the page: outlines of its elements, and copies of what they show. */
export type Layer = { boxes: Box[]; pieces: Element[] }

/** Smaller elements than this get no outline. */
const SMALLEST = { width: 60, height: 20 }
/** Each of these is one piece, whatever is inside. */
const WHOLE = 'svg, button'

const depthOf = (element: Element, root: Element): number => {
  let depth = 0
  for (let at: Element | null = element; at && at !== root; at = at.parentElement) depth++
  return depth
}

function outlineOf(element: Element): Box | null {
  const { left, top, right, bottom } = element.getBoundingClientRect()
  const from = Math.max(0, top)
  const width = right - left
  const height = Math.min(window.innerHeight, bottom) - from
  if (width < SMALLEST.width || height < SMALLEST.height) return null
  return { left, top: from, width, height, tag: element.tagName.toLowerCase() }
}

/** Takes what is on screen apart, outermost layer first. */
export function readLayers(root: Element): Layer[] {
  const byDepth = new Map<number, Layer>()
  const layerAt = (depth: number): Layer => {
    const layer = byDepth.get(depth) ?? { boxes: [], pieces: [] }
    byDepth.set(depth, layer)
    return layer
  }
  for (const element of root.querySelectorAll('*')) {
    if (element.children.length === 0 || element.closest(WHOLE)) continue
    const { visibility, opacity } = getComputedStyle(element)
    if (visibility === 'hidden' || opacity === '0') continue
    const box = outlineOf(element)
    if (box) layerAt(depthOf(element, root)).boxes.push(box)
  }
  for (const piece of findDebris(root)) {
    const copy = createShard(piece)
    // Placed on the screen, not on the page.
    copy.style.left = `${piece.left}px`
    copy.style.top = `${piece.top}px`
    layerAt(depthOf(piece.source, root) + 1).pieces.push(copy)
  }
  // Depths with nothing to show would only leave gaps.
  return [...byDepth.entries()].sort(([a], [b]) => a - b).map(([, layer]) => layer)
}
