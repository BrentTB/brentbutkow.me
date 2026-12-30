import { expect, it } from 'vitest'
import { wrapText } from './wrap-text'

it('breaks between words without losing any', () => {
  expect(wrapText('one two three four', 9)).toEqual(['one two', 'three', 'four'])
})
