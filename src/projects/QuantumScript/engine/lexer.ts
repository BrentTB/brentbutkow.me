import { Sym, isDigit, isLetter, isStrippedWhitespace } from './chars'
import { SourceSpan, StrippedLine } from './source'

export const TokenKind = {
  letters: 'letters',
  digits: 'digits',
  symbol: 'symbol',
  period: 'period',
  comment: 'comment',
  unknown: 'unknown',
} as const
export type TokenKind = (typeof TokenKind)[keyof typeof TokenKind]

export interface Token {
  kind: TokenKind
  text: string
  span: SourceSpan
}

const CODE_SYMBOLS = new Set<string>([
  Sym.multiply,
  Sym.add,
  Sym.divide,
  Sym.subtract,
  Sym.modulo,
  Sym.ifGreater,
  Sym.ifLess,
  Sym.elseBranch,
  Sym.endIf,
  Sym.printNum,
  Sym.printChr,
  Sym.assign,
  Sym.tape,
])

/** Tokenizes one raw line; whitespace is skipped, everything else (incl. the comment) is kept. */
export function lexLine(raw: string, line: number): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < raw.length) {
    const ch = raw[i]
    if (isStrippedWhitespace(ch)) {
      i++
      continue
    }
    if (ch === Sym.comment) {
      tokens.push({
        kind: TokenKind.comment,
        text: raw.slice(i),
        span: { line, colStart: i, colEnd: raw.length },
      })
      break
    }
    const start = i
    if (isLetter(ch)) {
      while (i < raw.length && isLetter(raw[i])) i++
      tokens.push({
        kind: TokenKind.letters,
        text: raw.slice(start, i),
        span: { line, colStart: start, colEnd: i },
      })
      continue
    }
    if (isDigit(ch)) {
      while (i < raw.length && isDigit(raw[i])) i++
      tokens.push({
        kind: TokenKind.digits,
        text: raw.slice(start, i),
        span: { line, colStart: start, colEnd: i },
      })
      continue
    }
    i++
    const kind =
      ch === Sym.period
        ? TokenKind.period
        : CODE_SYMBOLS.has(ch)
          ? TokenKind.symbol
          : TokenKind.unknown
    tokens.push({ kind, text: ch, span: { line, colStart: start, colEnd: i } })
  }
  return tokens
}

/** Tokenizes the whole program, one token list per raw line (blank lines yield empty lists). */
export function lexSource(source: string): Token[][] {
  return source.split('\n').map((raw, line) => lexLine(raw, line))
}

// Strips comments/whitespace while keeping a per-char map back to original columns. Lines that
// are empty after stripping are dropped — they hold no function (a superset of the original,
// which corrupted its function index on blank lines).
export function stripSource(source: string): StrippedLine[] {
  const lines: StrippedLine[] = []
  lexSource(source).forEach((tokens, line) => {
    let text = ''
    const cols: number[] = []
    for (const token of tokens) {
      if (token.kind === TokenKind.comment) continue
      for (let k = 0; k < token.text.length; k++) {
        text += token.text[k]
        cols.push(token.span.colStart + k)
      }
    }
    if (text.length > 0) lines.push({ line, text, cols })
  })
  return lines
}
