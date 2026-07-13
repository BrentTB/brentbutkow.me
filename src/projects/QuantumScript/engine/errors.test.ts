import { describe, expect, it } from 'vitest'
import { QtsErrorKind, formatQtsError, qtsError } from './errors'

describe('formatQtsError', () => {
  it('renders kind, 1-based position, scope, and message', () => {
    const error = qtsError(
      QtsErrorKind.unknownIdentifier,
      `'zz' is not a function or a variable`,
      { line: 2, colStart: 4, colEnd: 6 },
      'fb'
    )
    expect(formatQtsError(error)).toBe(
      `unknownIdentifier at line 3, col 5 in fb: 'zz' is not a function or a variable`
    )
  })

  it('omits the scope when there is no function name', () => {
    const error = qtsError(QtsErrorKind.badHeaderSize, 'no width', {
      line: 0,
      colStart: 0,
      colEnd: 1,
    })
    expect(formatQtsError(error)).toBe('badHeaderSize at line 1, col 1: no width')
  })
})
