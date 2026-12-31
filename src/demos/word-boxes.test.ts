import { afterEach, expect, it, vi } from 'vitest'
import { readWordBoxes } from './word-boxes'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

it('joins the letters of a title into words, and keeps the space between words open', () => {
  document.body.innerHTML = [...'ab cd'].map((letter) => `<span>${letter}</span>`).join('')
  // Each letter is 10px wide and sits against the one before it.
  Range.prototype.getClientRects = function (this: Range) {
    const index = [...document.body.children].indexOf(this.startContainer.parentElement!)
    return [new DOMRect(index * 10, 0, 10, 100)] as unknown as DOMRectList
  }
  const spans = readWordBoxes(document.body).map(({ left, right }) => [left, right])
  expect(spans).toEqual([
    [0, 20],
    [30, 50],
  ])
})
