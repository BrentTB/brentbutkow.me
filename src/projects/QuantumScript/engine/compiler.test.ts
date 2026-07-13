import { describe, expect, it } from 'vitest'
import { Op, tryCompile } from './compiler'
import { QtsErrorKind } from './errors'

function compileError(source: string) {
  const result = tryCompile(source)
  if (result.ok) throw new Error('expected compilation to fail')
  return result.error
}

describe('tryCompile — static checks', () => {
  const cases: { name: string; source: string; kind: QtsErrorKind }[] = [
    { name: 'a digit in the code section', source: '1.a.@5.', kind: QtsErrorKind.numberInCode },
    { name: 'unknown identifier', source: '1..@z.', kind: QtsErrorKind.unknownIdentifier },
    { name: 'unclosed if', source: '1.a.>aa.', kind: QtsErrorKind.unbalancedIf },
    { name: 'stray end-if', source: '1.a.a|.', kind: QtsErrorKind.unbalancedIf },
    { name: 'else outside an if', source: '1.a.:a.', kind: QtsErrorKind.danglingElse },
    { name: 'two elses in one if', source: '1.a.>aa:a:a|.', kind: QtsErrorKind.danglingElse },
    {
      name: 'math target is a function',
      source: '1.ab.+fab.\nfxy..=xy.x',
      kind: QtsErrorKind.targetNotAVariable,
    },
    { name: 'math target is a symbol', source: '1.a.+@aa.', kind: QtsErrorKind.targetNotAVariable },
    { name: 'assign target unknown', source: '1.a.=za.', kind: QtsErrorKind.unknownIdentifier },
    { name: 'code ends mid-expression', source: '1.a.+a.', kind: QtsErrorKind.unexpectedEnd },
    {
      name: 'too few call arguments',
      source: '1.a.fa.\nfxy..=xy.x',
      kind: QtsErrorKind.arityMismatch,
    },
    { name: 'unsupported character', source: '1.a.&a.', kind: QtsErrorKind.illegalCharacter },
  ]

  for (const { name, source, kind } of cases) {
    it(name, () => {
      const error = compileError(source)
      expect(error.kind).toBe(kind)
      expect(error.span.colEnd).toBeGreaterThan(error.span.colStart)
    })
  }

  it('multi-value call overshooting an arity is a compile-time arityMismatch', () => {
    // d returns 2 values; f takes 3 — d,d supplies 4.
    const source = '1..fdd.\nd.qr..qr\nfxyz..=xy.x'
    const error = compileError(source)
    expect(error.kind).toBe(QtsErrorKind.arityMismatch)
  })

  it('hostile deep nesting fails cleanly instead of blowing the JS stack', () => {
    const error = compileError(`1.a.${'@'.repeat(5_000)}a.`)
    expect(error.kind).toBe(QtsErrorKind.nestingTooDeep)
  })

  it('reports the function whose body failed', () => {
    const error = compileError('1...\nfab..@z.')
    expect(error.functionName).toBe('f')
    expect(error.span.line).toBe(1)
  })
})

describe('tryCompile — code generation', () => {
  it('compiles the if into jumps and gives an elseless false branch a zero value', () => {
    const result = tryCompile('1.a.>aa|.')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const ops = result.program.instrs.map((i) => i.op)
    expect(ops).toEqual([Op.load, Op.jle, Op.load, Op.jump, Op.pushZero, Op.pop, Op.ret])
  })

  it('every instruction points at a span', () => {
    const result = tryCompile('1.a5.>cababa|.\nbz..@z.\ncz.f4.-zzf.z')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const { instrs, spans } = result.program
    for (const instr of instrs) {
      expect(spans[instr.spanIdx]).toBeDefined()
    }
  })

  it('an unnamed return still yields one value to the caller', () => {
    const result = tryCompile('1..f.\nf...')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.program.functions[1].returnCount).toBe(1)
  })
})
