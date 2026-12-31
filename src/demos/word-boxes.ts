import { Box } from './sand-grid'

/** Solid whole, whatever is inside. */
const WHOLE = 'svg, img, button, canvas, input, textarea, select'
/** The part of a line's height above and below its letters. */
const LETTER_INSET = 0.24

/** Boxes closer than this are letters of one word, since a page title gives each letter its own element. */
const LETTER_GAP_PX = 1.5

/** Every word on the page as a box of its own, on screen or not, in page pixels. */
export function readWordBoxes(root: Element): Box[] {
  const boxes: Box[] = []
  const { scrollX, scrollY } = window
  const range = document.createRange()
  const add = ({ left, top, right, bottom, width, height }: DOMRect, inset: number) => {
    // Text for screen readers only is squeezed into a single pixel.
    if (width <= 1 || height <= 1) return
    const last = boxes[boxes.length - 1]
    const box = {
      left: left + scrollX,
      top: top + scrollY + height * inset,
      right: right + scrollX,
      bottom: bottom + scrollY - height * inset,
    }
    const joins =
      last && Math.abs(last.top - box.top) < 1 && Math.abs(box.left - last.right) < LETTER_GAP_PX
    if (joins) last.right = box.right
    else boxes.push(box)
  }
  const visit = (element: Element) => {
    if (element.matches('script, style, canvas[aria-hidden="true"], [aria-hidden="true"] canvas'))
      return
    const { visibility, opacity, position, display } = getComputedStyle(element)
    // Anything pinned to the window has no place on the page.
    if (position === 'fixed' || position === 'sticky') return
    if (visibility === 'hidden' || opacity === '0' || display === 'none') return
    if (element.matches(WHOLE)) return add(element.getBoundingClientRect(), 0)
    for (const node of element.childNodes) {
      if (node instanceof Element) visit(node)
      else if (node instanceof Text) {
        for (const { index, 0: word } of node.data.matchAll(/\S+/g)) {
          range.setStart(node, index)
          range.setEnd(node, index + word.length)
          for (const rect of range.getClientRects()) add(rect, LETTER_INSET)
        }
      }
    }
  }
  visit(root)
  return boxes
}
