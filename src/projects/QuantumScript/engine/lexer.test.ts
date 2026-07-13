import { describe, expect, it } from 'vitest'
import { TokenKind, lexLine, stripSource } from './lexer'

describe('lexLine', () => {
  it('classifies letters, digits, symbols, periods, and comments with original spans', () => {
    const tokens = lexLine('ab 12.>| # trailing', 0)
    expect(tokens.map((t) => [t.kind, t.text])).toEqual([
      [TokenKind.letters, 'ab'],
      [TokenKind.digits, '12'],
      [TokenKind.period, '.'],
      [TokenKind.symbol, '>'],
      [TokenKind.symbol, '|'],
      [TokenKind.comment, '# trailing'],
    ])
    expect(tokens[1].span).toEqual({ line: 0, colStart: 3, colEnd: 5 })
    expect(tokens[5].span).toEqual({ line: 0, colStart: 9, colEnd: 19 })
  })

  it('marks characters outside the language as unknown', () => {
    const tokens = lexLine('a&b', 2)
    expect(tokens.map((t) => t.kind)).toEqual([
      TokenKind.letters,
      TokenKind.unknown,
      TokenKind.letters,
    ])
    expect(tokens[1].span).toEqual({ line: 2, colStart: 1, colEnd: 2 })
  })
})

describe('stripSource', () => {
  it('removes comments and whitespace while mapping chars back to original columns', () => {
    const [line] = stripSource('a b\tc # gone')
    expect(line.text).toBe('abc')
    expect(line.cols).toEqual([0, 2, 4])
  })

  it('strips tabs and carriage returns like spaces (superset of the original)', () => {
    const [line] = stripSource('\ta\r b\r\n')
    expect(line.text).toBe('ab')
  })

  it('drops lines left empty after stripping but keeps original line numbers', () => {
    const lines = stripSource('1.a..\n\n# only a comment\nfz..@z.')
    expect(lines.map((l) => l.line)).toEqual([0, 3])
  })
})
