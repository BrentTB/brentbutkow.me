// Operator and symbol constants shared by the lexer, parser, compiler, and editor highlighter.
export const Sym = {
  multiply: '*',
  add: '+',
  divide: '/',
  subtract: '-',
  modulo: '%',
  ifGreater: '>',
  ifLess: '<',
  elseBranch: ':',
  endIf: '|',
  printNum: '@',
  printChr: '$',
  assign: '=',
  comment: '#',
  period: '.',
  tape: '_',
} as const
export type Sym = (typeof Sym)[keyof typeof Sym]

export function isLetter(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')
}

export function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9'
}

// The original interpreter strips only ' '; tabs and \r are a documented superset divergence.
export function isStrippedWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\r'
}
