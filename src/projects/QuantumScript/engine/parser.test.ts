import { describe, expect, it } from 'vitest'
import { QtsCompileError, QtsError, QtsErrorKind } from './errors'
import { MAIN_FUNCTION_NAME, parseProgram } from './parser'

function parseError(source: string): QtsError {
  try {
    parseProgram(source)
  } catch (err) {
    if (err instanceof QtsCompileError) return err.qts
    throw err
  }
  throw new Error('expected parseProgram to fail')
}

describe('parseProgram — happy path', () => {
  it('reads the main header: width, CLI params, decls with signed defaults', () => {
    const program = parseProgram('2ab.qw4erpl-5..ab')
    expect(program.varSize).toBe(2)
    const main = program.functions[0]
    expect(main.name).toBe(MAIN_FUNCTION_NAME)
    expect(main.arity).toBe(1)
    expect(main.slotNames).toEqual(['ab', 'qw', 'er', 'pl'])
    expect(main.declInits).toEqual([4n, 0n, -5n])
    expect(main.returnSlots).toEqual([0])
  })

  it('indexes functions by name with their params', () => {
    const program = parseProgram('1..fa.\nfx.y2.=yx.y')
    expect(program.functionIndex.get('f')).toBe(1)
    const f = program.functions[1]
    expect(f.name).toBe('f')
    expect(f.arity).toBe(1)
    expect(f.slotNames).toEqual(['x', 'y'])
    expect(f.declInits).toEqual([2n])
  })

  it('reads multi-name return sections into slot lists', () => {
    const program = parseProgram('1...\ndab.qr./qab%rab.qr')
    expect(program.functions[1].returnSlots).toEqual([2, 3])
  })
})

describe('parseProgram — errors carry the right kind and a span', () => {
  const cases: { name: string; source: string; kind: QtsErrorKind; line?: number }[] = [
    { name: 'empty program', source: '   \n# nothing', kind: QtsErrorKind.missingSections },
    { name: 'too few periods', source: '1.a.', kind: QtsErrorKind.missingSections },
    { name: 'too many periods', source: '1.a...', kind: QtsErrorKind.missingSections },
    { name: 'missing identifier width', source: 'ab...', kind: QtsErrorKind.badHeaderSize },
    { name: 'zero identifier width', source: '0...', kind: QtsErrorKind.badHeaderSize },
    {
      name: 'main params not a multiple of the width',
      source: '2abc...',
      kind: QtsErrorKind.badHeaderSize,
    },
    {
      name: 'function line shorter than a name',
      source: '2...\nf...',
      kind: QtsErrorKind.badHeaderSize,
      line: 1,
    },
    { name: 'digit inside a name', source: '2a1...', kind: QtsErrorKind.illegalCharacter },
    {
      name: 'duplicate function',
      source: '1...\nf...\nf...',
      kind: QtsErrorKind.duplicateFunction,
      line: 2,
    },
    { name: 'duplicate variable', source: '1.a1a2..', kind: QtsErrorKind.duplicateVariable },
    {
      name: 'variable colliding with a function',
      source: '1.f4..\nf...',
      kind: QtsErrorKind.nameCollision,
    },
    {
      name: 'garbage declaration a-45-5',
      source: '1.a-45-5..',
      kind: QtsErrorKind.illegalCharacter,
    },
    {
      name: 'lone minus after a declaration',
      source: '1.a-..',
      kind: QtsErrorKind.illegalCharacter,
    },
    { name: 'declaration cut off mid-name', source: '2.a..', kind: QtsErrorKind.illegalCharacter },
    { name: 'undeclared return name', source: '1...z', kind: QtsErrorKind.badReturnName },
    {
      name: 'return section not a multiple of the width',
      source: '2.ab..a',
      kind: QtsErrorKind.badReturnName,
    },
  ]

  for (const { name, source, kind, line } of cases) {
    it(name, () => {
      const error = parseError(source)
      expect(error.kind).toBe(kind)
      expect(error.span.colEnd).toBeGreaterThan(error.span.colStart)
      if (line !== undefined) expect(error.span.line).toBe(line)
    })
  }

  it('spans survive comments and stripped whitespace', () => {
    // The duplicate 'a' sits at raw column 8, after spaces the stripper removes.
    const error = parseError('1. a1   a2 ..')
    expect(error.kind).toBe(QtsErrorKind.duplicateVariable)
    expect(error.span).toEqual({ line: 0, colStart: 8, colEnd: 9 })
  })
})
