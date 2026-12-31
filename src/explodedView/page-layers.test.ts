import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readLayers } from './page-layers'

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(10, 20, 300, 200)
  )
  Range.prototype.getBoundingClientRect = () => new DOMRect(10, 20, 50, 30)
})
afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const read = (html: string) => {
  document.body.innerHTML = html
  return readLayers(document.body)
}

it('sorts the page into layers by how deep each part is, with no empty ones between', () => {
  const layers = read('<main><section><p>hello <b>you</b></p></section></main>')
  expect(layers.map(({ boxes }) => boxes.map(({ tag }) => tag))).toEqual([
    ['main'],
    ['section'],
    ['p'],
    [],
    [],
  ])
  const text = layers.map(({ pieces }) => pieces.map(({ textContent }) => textContent).join(' '))
  expect(text).toEqual(['', '', '', 'hello', 'you'])
})

it('leaves out what is hidden or too small, and looks inside no button', () => {
  const hidden = read('<div style="visibility: hidden"><i>a</i></div><button><i>b</i></button>')
  expect(hidden.flatMap(({ boxes }) => boxes)).toEqual([])
  vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue(new DOMRect(0, 0, 10, 10))
  expect(read('<div><i>a</i></div>').flatMap(({ boxes }) => boxes)).toEqual([])
})

it('cuts an outline off at the edges of the screen', () => {
  vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue(
    new DOMRect(0, -500, 300, 5000)
  )
  const [{ boxes }] = read('<div><i>a</i></div>')
  expect(boxes[0]).toMatchObject({ top: 0, height: window.innerHeight })
})

it('shows what a field shows: what was typed, or else its placeholder, and never a password', () => {
  const fieldTexts = (html: string) =>
    read(html).flatMap(({ pieces }) => pieces.map(({ textContent }) => textContent))
  expect(fieldTexts('<input placeholder="try help">')).toEqual(['try help'])
  expect(fieldTexts('<input placeholder="try help" value="ls">')).toEqual(['ls'])
  expect(fieldTexts('<textarea placeholder="Say hello"></textarea>')).toEqual(['Say hello'])
  expect(fieldTexts('<input type="password" placeholder="Password" value="secret">')).toEqual([])
  expect(fieldTexts('<input type="checkbox">')).toEqual([])
})
