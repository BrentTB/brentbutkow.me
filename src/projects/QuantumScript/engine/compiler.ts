import { Sym, isDigit, isLetter } from './chars'
import { QtsCompileError, QtsError, QtsErrorKind, qtsError } from './errors'
import { ParsedFunction, ParsedProgram, parseProgram } from './parser'
import { SourceSpan, spanAt } from './source'

export const Op = {
  load: 'load',
  loadTape: 'loadTape',
  math: 'math',
  mathTape: 'mathTape',
  assign: 'assign',
  assignTape: 'assignTape',
  printNum: 'printNum',
  printChr: 'printChr',
  jle: 'jle',
  jgt: 'jgt',
  jump: 'jump',
  pop: 'pop',
  pushZero: 'pushZero',
  call: 'call',
  ret: 'ret',
} as const
export type Op = (typeof Op)[keyof typeof Op]

// Math kinds are indexed into instr.a; the VM dispatches on the index.
export const MathKindList = ['add', 'subtract', 'multiply', 'divide', 'modulo'] as const

const MATH_KIND_BY_SYMBOL = new Map<string, number>([
  [Sym.add, MathKindList.indexOf('add')],
  [Sym.subtract, MathKindList.indexOf('subtract')],
  [Sym.multiply, MathKindList.indexOf('multiply')],
  [Sym.divide, MathKindList.indexOf('divide')],
  [Sym.modulo, MathKindList.indexOf('modulo')],
])

interface Instr {
  op: Op
  /** slot / jump target / callee fnIdx / math-kind index / pop count — meaning depends on op. */
  a: number
  /** math target slot; unused otherwise. */
  b: number
  spanIdx: number
}

export interface CompiledFunction {
  name: string
  entry: number
  arity: number
  slotCount: number
  slotNames: string[]
  /** Initial values for slots [arity ..] — applied on every call. */
  declInits: bigint[]
  returnSlots: number[]
  /** Values a call yields on the caller's stack (min 1 — an unnamed return yields a single 0). */
  returnCount: number
}

export interface CompiledProgram {
  varSize: number
  instrs: Instr[]
  spans: SourceSpan[]
  functions: CompiledFunction[]
}

export type CompileResult = { ok: true; program: CompiledProgram } | { ok: false; error: QtsError }

export function compileSource(source: string): CompiledProgram {
  return new Compiler(parseProgram(source)).compile()
}

/** Exception-free wrapper for UI callers. */
export function tryCompile(source: string): CompileResult {
  try {
    return { ok: true, program: compileSource(source) }
  } catch (err) {
    if (err instanceof QtsCompileError) return { ok: false, error: err.qts }
    throw err
  }
}

// Expression nesting is compile-time recursive; a hostile `@@@@…` string must produce a clean
// error instead of blowing the compiler's own JS stack.
const MAX_EXPR_NESTING = 1000

type Target = { tape: false; slot: number } | { tape: true }

class Compiler {
  private readonly instrs: Instr[] = []
  private readonly spans: SourceSpan[] = []
  private readonly fns: CompiledFunction[]

  // Cursor state for the function currently being compiled.
  private fn!: ParsedFunction
  private slotIndex!: Map<string, number>
  private pos = 0

  constructor(private readonly parsed: ParsedProgram) {
    this.fns = parsed.functions.map((fn) => ({
      name: fn.name,
      entry: 0,
      arity: fn.arity,
      slotCount: fn.slotNames.length,
      slotNames: fn.slotNames,
      declInits: fn.declInits,
      returnSlots: fn.returnSlots,
      returnCount: Math.max(fn.returnSlots.length, 1),
    }))
  }

  compile(): CompiledProgram {
    this.parsed.functions.forEach((fn, fnIdx) => this.compileFunction(fn, fnIdx))
    return {
      varSize: this.parsed.varSize,
      instrs: this.instrs,
      spans: this.spans,
      functions: this.fns,
    }
  }

  private compileFunction(fn: ParsedFunction, fnIdx: number): void {
    this.fn = fn
    this.slotIndex = new Map(fn.slotNames.map((name, slot) => [name, slot]))
    this.pos = fn.codeStart
    this.fns[fnIdx].entry = this.instrs.length
    // Statement discipline: every top-level expression's value is discarded.
    while (this.pos < fn.codeEnd) {
      const span = this.here()
      const count = this.compileExpr(0)
      this.emit(Op.pop, count, 0, span)
    }
    this.emit(Op.ret, fnIdx, 0, fn.returnSpan)
  }

  private emit(op: Op, a: number, b: number, span: SourceSpan): number {
    this.spans.push(span)
    this.instrs.push({ op, a, b, spanIdx: this.spans.length - 1 })
    return this.instrs.length - 1
  }

  private patch(instrIdx: number, target: number): void {
    this.instrs[instrIdx].a = target
  }

  private here(length = 1): SourceSpan {
    return spanAt(this.fn.stripped, this.pos, length)
  }

  private fail(kind: QtsErrorKind, message: string, span?: SourceSpan): never {
    throw new QtsCompileError(qtsError(kind, message, span ?? this.here(), this.fn.name))
  }

  /** Reads exactly varSize identifier chars at the cursor. */
  private readChunk(): { name: string; span: SourceSpan } {
    const { varSize } = this.parsed
    const end = this.fn.codeEnd
    if (end - this.pos < varSize) {
      this.fail(
        QtsErrorKind.unexpectedEnd,
        `identifier cut off — '${this.fn.stripped.text.slice(this.pos, end)}' is shorter than the identifier width ${varSize}`,
        this.here(end - this.pos)
      )
    }
    const name = this.fn.stripped.text.slice(this.pos, this.pos + varSize)
    const span = this.here(varSize)
    for (const ch of name) {
      if (!isLetter(ch)) {
        this.fail(
          QtsErrorKind.unknownIdentifier,
          `'${name}' is not a valid identifier — names use letters only`,
          span
        )
      }
    }
    this.pos += varSize
    return { name, span }
  }

  /** Compiles one expression; returns how many values it leaves on the stack. */
  private compileExpr(depth: number): number {
    if (depth > MAX_EXPR_NESTING) {
      this.fail(
        QtsErrorKind.nestingTooDeep,
        `expressions nest deeper than ${MAX_EXPR_NESTING} levels`
      )
    }
    if (this.pos >= this.fn.codeEnd) {
      this.fail(
        QtsErrorKind.unexpectedEnd,
        'expected an expression before the end of the code section'
      )
    }
    const ch = this.fn.stripped.text[this.pos]

    if (isLetter(ch)) {
      const { name, span } = this.readChunk()
      const slot = this.slotIndex.get(name)
      if (slot !== undefined) {
        this.emit(Op.load, slot, 0, span)
        return 1
      }
      const fnIdx = this.parsed.functionIndex.get(name)
      if (fnIdx !== undefined) return this.compileCall(fnIdx, span, depth)
      this.fail(QtsErrorKind.unknownIdentifier, `'${name}' is not a function or a variable`, span)
    }

    if (isDigit(ch)) {
      let end = this.pos
      while (end < this.fn.codeEnd && isDigit(this.fn.stripped.text[end])) end++
      this.fail(
        QtsErrorKind.numberInCode,
        `numbers can't appear in code — declare '${this.fn.stripped.text.slice(this.pos, end)}' as a variable instead`,
        this.here(end - this.pos)
      )
    }

    const mathKind = MATH_KIND_BY_SYMBOL.get(ch)
    if (mathKind !== undefined) return this.compileMath(mathKind, depth)

    switch (ch) {
      case Sym.assign:
        return this.compileAssign(depth)
      case Sym.printNum:
        return this.compilePrint(Op.printNum, depth)
      case Sym.printChr:
        return this.compilePrint(Op.printChr, depth)
      case Sym.ifGreater:
      case Sym.ifLess:
        return this.compileIf(ch, depth)
      case Sym.tape: {
        const span = this.here()
        this.pos++
        this.compileSingle(depth + 1)
        this.emit(Op.loadTape, 0, 0, span)
        return 1
      }
      case Sym.elseBranch:
        this.fail(
          QtsErrorKind.danglingElse,
          `':' outside an if — else branches live inside > or < … |`
        )
        break
      case Sym.endIf:
        this.fail(QtsErrorKind.unbalancedIf, `'|' without a matching > or <`)
        break
    }
    this.fail(QtsErrorKind.illegalCharacter, `'${ch}' is not a QuantumScript command`)
  }

  /** Compiles an expression in single-value context: extra return values are dropped. */
  private compileSingle(depth: number): void {
    const span = this.here()
    const count = this.compileExpr(depth)
    if (count > 1) this.emit(Op.pop, count - 1, 0, span)
  }

  /** Assignment target: a variable slot, or the tape (its index expression compiles here). */
  private readTarget(opName: string, depth: number): Target {
    if (this.pos >= this.fn.codeEnd) {
      this.fail(
        QtsErrorKind.unexpectedEnd,
        `'${opName}' needs a target before the end of the section`
      )
    }
    const ch = this.fn.stripped.text[this.pos]
    if (ch === Sym.tape) {
      this.pos++
      this.compileSingle(depth + 1)
      return { tape: true }
    }
    if (!isLetter(ch)) {
      this.fail(
        QtsErrorKind.targetNotAVariable,
        `'${opName}' assigns to a variable — '${ch}' can't be a target`
      )
    }
    const { name, span } = this.readChunk()
    const slot = this.slotIndex.get(name)
    if (slot !== undefined) return { tape: false, slot }
    if (this.parsed.functionIndex.has(name)) {
      this.fail(
        QtsErrorKind.targetNotAVariable,
        `'${name}' is a function — the target must be a variable`,
        span
      )
    }
    this.fail(QtsErrorKind.unknownIdentifier, `'${name}' is not a variable of this function`, span)
  }

  private compileMath(mathKind: number, depth: number): number {
    const opSpan = this.here()
    const opName = this.fn.stripped.text[this.pos]
    this.pos++
    const target = this.readTarget(opName, depth)
    this.compileSingle(depth + 1)
    this.compileSingle(depth + 1)
    if (target.tape) this.emit(Op.mathTape, mathKind, 0, opSpan)
    else this.emit(Op.math, mathKind, target.slot, opSpan)
    return 1
  }

  private compileAssign(depth: number): number {
    const opSpan = this.here()
    this.pos++
    const target = this.readTarget(Sym.assign, depth)
    this.compileSingle(depth + 1)
    if (target.tape) this.emit(Op.assignTape, 0, 0, opSpan)
    else this.emit(Op.assign, target.slot, 0, opSpan)
    return 1
  }

  private compilePrint(op: Op, depth: number): number {
    const opSpan = this.here()
    this.pos++
    this.compileSingle(depth + 1)
    this.emit(op, 0, 0, opSpan)
    return 1
  }

  /**
   * If-expressions compile to two jumps:
   *   cond; JLE/JGT else; then…(1 value); JUMP end; else: else…(1 value) | PUSH_ZERO; end:
   * The branch value is its last expression, 0 for an empty or untaken-elseless branch.
   */
  private compileIf(sym: string, depth: number): number {
    const opSpan = this.here()
    this.pos++
    this.compileSingle(depth + 1) // condition
    const skipIdx = this.emit(sym === Sym.ifGreater ? Op.jle : Op.jgt, 0, 0, opSpan)

    this.compileBranch(depth, true)
    const jumpEndIdx = this.emit(Op.jump, 0, 0, opSpan)
    this.patch(skipIdx, this.instrs.length)

    if (this.pos < this.fn.codeEnd && this.fn.stripped.text[this.pos] === Sym.elseBranch) {
      this.pos++
      this.compileBranch(depth, false)
    } else {
      this.emit(Op.pushZero, 0, 0, opSpan)
    }
    this.patch(jumpEndIdx, this.instrs.length)

    if (this.pos >= this.fn.codeEnd || this.fn.stripped.text[this.pos] !== Sym.endIf) {
      this.fail(QtsErrorKind.unbalancedIf, `this if never closes — missing '|'`, opSpan)
    }
    this.pos++
    return 1
  }

  /** Branch body: all expressions but the last are discarded; empty bodies yield 0. */
  private compileBranch(depth: number, stopAtElse: boolean): void {
    let pending = 0
    let empty = true
    while (this.pos < this.fn.codeEnd) {
      const ch = this.fn.stripped.text[this.pos]
      if (ch === Sym.endIf) break
      if (ch === Sym.elseBranch) {
        if (stopAtElse) break
        this.fail(QtsErrorKind.danglingElse, `a second ':' in the same if — one else per if`)
      }
      if (!empty) this.emit(Op.pop, pending, 0, this.here())
      pending = this.compileExpr(depth + 1)
      empty = false
    }
    if (empty) this.emit(Op.pushZero, 0, 0, this.here())
    else if (pending > 1) this.emit(Op.pop, pending - 1, 0, this.here())
  }

  /** Arguments gather greedily left-to-right; each expression contributes its full value tuple. */
  private compileCall(fnIdx: number, nameSpan: SourceSpan, depth: number): number {
    const callee = this.fns[fnIdx]
    let got = 0
    while (got < callee.arity) {
      if (this.pos >= this.fn.codeEnd) {
        this.fail(
          QtsErrorKind.arityMismatch,
          `${callee.name} needs ${callee.arity} value(s) — the code ends after ${got}`,
          nameSpan
        )
      }
      got += this.compileExpr(depth + 1)
    }
    if (got > callee.arity) {
      this.fail(
        QtsErrorKind.arityMismatch,
        `${callee.name} takes ${callee.arity} value(s) but these arguments supply ${got} — a multi-value call overshoots`,
        nameSpan
      )
    }
    this.emit(Op.call, fnIdx, 0, nameSpan)
    return callee.returnCount
  }
}
