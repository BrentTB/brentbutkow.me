import { describe, expect, it } from 'vitest'
import { isTypingTarget } from './is-typing-target'

describe('isTypingTarget', () => {
  it.each(['input', 'textarea', 'select'])('claims a %s', (tag) => {
    expect(isTypingTarget(document.createElement(tag))).toBe(true)
  })

  it('leaves buttons, the page and non-elements to page shortcuts', () => {
    expect(isTypingTarget(document.createElement('button'))).toBeFalsy()
    expect(isTypingTarget(document.body)).toBeFalsy()
    expect(isTypingTarget(window)).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})
