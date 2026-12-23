import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { restoreLayout, showPage, stubLayout } from '../render-cheat-hook'
import { findDebris, MAX_WORDS } from './find-debris'

beforeEach(stubLayout)
afterEach(restoreLayout)

describe('findDebris', () => {
  const texts = (html: string) => findDebris(showPage(html)).map(({ text }) => text)

  it('breaks headings into letters and other text into words', () => {
    expect(texts('<h1>Hi yo</h1><p>two words</p>')).toEqual(['H', 'i', 'y', 'o', 'two', 'words'])
  })

  it('keeps buttons, pictures and chips whole', () => {
    const html = '<button>Go now</button><img /><span style="border: 1px solid red">a chip</span>'
    expect(texts(html)).toEqual([null, null, null])
  })

  it('leaves fields, games and hidden text out', () => {
    expect(texts('<input /><canvas></canvas><p style="opacity: 0">secret</p>')).toEqual([])
  })

  it('leaves text scrolled out of a box where it is', () => {
    const main = showPage(
      '<div style="overflow: auto"><p>above</p><p>cut</p><p>inside</p></div><p>below</p>'
    )
    const boxes = new Map<Element, DOMRect>([
      [main.querySelector('div')!, new DOMRect(0, 100, 200, 100)],
      ...[50, 85, 120, 300].map((top, index): [Element, DOMRect] => [
        main.querySelectorAll('p')[index],
        new DOMRect(0, top, 50, 20),
      ]),
    ])
    const page = new DOMRect(0, 0, 500, 500)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element
    ) {
      return boxes.get(this) ?? page
    })
    Range.prototype.getBoundingClientRect = function () {
      return boxes.get(this.startContainer.parentElement!) ?? page
    }
    expect(findDebris(main).map(({ text }) => text)).toEqual(['inside', 'below'])
  })

  it('uses longer runs, not more pieces, for a wall of text', () => {
    const words = Array.from({ length: MAX_WORDS * 3 }, () => 'word').join(' ')
    expect(texts(`<p>${words}</p>`).length).toBeLessThanOrEqual(MAX_WORDS)
  })
})
