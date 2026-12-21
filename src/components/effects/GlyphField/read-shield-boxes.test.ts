import { afterEach, describe, expect, it, vi } from 'vitest'
import { readShieldBoxes, SHIELD_ATTRIBUTE } from './read-shield-boxes'

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, right: left + width, bottom: top + height, width, height }) as DOMRect

// jsdom has no Range.getClientRects; each test installs one that reports fixed rects.
const stubRects = (rects: DOMRect[]) => {
  Range.prototype.getClientRects = () => rects as unknown as DOMRectList
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('readShieldBoxes', () => {
  it('returns page-coordinate boxes for visible text, skipping blanks and scripts', () => {
    document.body.innerHTML =
      '<p>Hello</p><p>   </p><script>var x = 1</script><nav style="position: fixed">Menu</nav>'
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(100)
    stubRects([rect(10, 20, 50, 16)])
    const boxes = readShieldBoxes()
    expect(boxes).toHaveLength(2)
    expect(boxes[0]).toMatchObject({ top: 120, pinned: false })
    expect(boxes[1]).toMatchObject({ top: 20, pinned: true })
  })

  it('ignores zero-size rects (hidden text)', () => {
    document.body.innerHTML = '<p>Hidden</p>'
    stubRects([rect(0, 0, 0, 0)])
    expect(readShieldBoxes()).toHaveLength(0)
  })
  it('includes the whole box of an element marked to shield, like a game board', () => {
    document.body.innerHTML = `<div ${SHIELD_ATTRIBUTE}></div>`
    stubRects([])
    const board = document.querySelector('div') as HTMLElement
    vi.spyOn(board, 'getBoundingClientRect').mockReturnValue(rect(40, 60, 300, 300))
    expect(readShieldBoxes()).toEqual([
      { left: 40, top: 60, right: 340, bottom: 360, pinned: false },
    ])
  })
})
