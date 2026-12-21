import type { ShieldBox } from './engine/text-shield'

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CANVAS', 'SVG', 'TEMPLATE'])

const isPinned = (el: Element, cache: Map<Element, boolean>): boolean => {
  const known = cache.get(el)
  if (known !== undefined) return known
  const { position } = getComputedStyle(el)
  const pinned =
    position === 'fixed' ||
    position === 'sticky' ||
    (el.parentElement !== null && isPinned(el.parentElement, cache))
  cache.set(el, pinned)
  return pinned
}

/** Marks a non-text element (a game board, say) that the glyph field should dim behind. */
export const SHIELD_ATTRIBUTE = 'data-glyph-shield'

/**
 * Reads the boxes the glyph field dims behind: every visible line of text, plus every element marked
 * with SHIELD_ATTRIBUTE. Page coordinates; viewport ones inside fixed or sticky containers.
 */
export function readShieldBoxes(root: HTMLElement = document.body): ShieldBox[] {
  const boxes: ShieldBox[] = []
  const pinnedCache = new Map<Element, boolean>()
  const { scrollX, scrollY } = window
  const push = (r: DOMRect, pinned: boolean) => {
    if (r.width === 0 || r.height === 0) return
    const dx = pinned ? 0 : scrollX
    const dy = pinned ? 0 : scrollY
    boxes.push({
      left: r.left + dx,
      top: r.top + dy,
      right: r.right + dx,
      bottom: r.bottom + dy,
      pinned,
    })
  }
  for (const el of root.querySelectorAll(`[${SHIELD_ATTRIBUTE}]`)) {
    push(el.getBoundingClientRect(), isPinned(el, pinnedCache))
  }

  const range = document.createRange()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement
      if (!parent || SKIP_TAGS.has(parent.tagName.toUpperCase())) return NodeFilter.FILTER_REJECT
      return node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    range.selectNodeContents(node)
    const rects = range.getClientRects()
    if (rects.length === 0) continue
    const parent = node.parentElement
    const pinned = parent !== null && isPinned(parent, pinnedCache)
    for (const r of rects) push(r, pinned)
  }
  range.detach()
  return boxes
}
