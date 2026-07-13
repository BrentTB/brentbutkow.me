import { CompiledFunction, CompiledProgram, MathKindList, Op } from './compiler'
import { QtsError, QtsErrorKind, qtsError } from './errors'
import { SourceSpan } from './source'
import { QtsTape, TapeEntry } from './tape'

export const StepStatus = { running: 'running', halted: 'halted', error: 'error' } as const
export type StepStatus = (typeof StepStatus)[keyof typeof StepStatus]

export interface StepResult {
  status: StepStatus
  /** Instructions consumed by this call. */
  executed: number
  /** Frame depth after the slice. */
  depth: number
  /** High-water mark within the slice — feeds the depth graph. */
  maxDepth: number
  /** Set when status === 'error'. */
  error?: QtsError
  /** Set when status === 'halted' (main's return value). */
  exitCode?: bigint
}

export interface VmLimits {
  maxFrames: number
  maxOperandStack: number
  maxOutputBytes: number
  maxTapeCells: number
}

// maxFrames sits below browser crash territory: ~1M frames measured ≈170–250 MB.
const DEFAULT_VM_LIMITS: VmLimits = {
  maxFrames: 2_000_000,
  maxOperandStack: 1_000_000,
  maxOutputBytes: 1_000_000,
  maxTapeCells: 1_000_000,
}

export interface FrameView {
  functionName: string
  variables: { name: string; value: bigint }[]
}

export interface VmSnapshot {
  pc: number
  status: StepStatus
  frames: { fnIdx: number; slots: bigint[]; retAddr: number }[]
  operands: bigint[]
  tape: Map<bigint, bigint>
  pendingOutput: string
  outputBytes: number
  instructionCount: number
  exitCode: bigint | null
  error: QtsError | null
}

interface Frame {
  fnIdx: number
  slots: bigint[]
  retAddr: number
}

const MAX_CODE_POINT = 0x10ffffn

export function createVm(program: CompiledProgram, args: bigint[], limits?: Partial<VmLimits>): Vm {
  return new Vm(program, args, { ...DEFAULT_VM_LIMITS, ...limits })
}

// The whole point: zero native recursion. One flat dispatch loop; CALL pushes a heap frame,
// RET pops it — the recursion ceiling is maxFrames (memory), not the JS call stack.
export class Vm {
  private pc: number
  private status: StepStatus = StepStatus.running
  private readonly frames: Frame[] = []
  private readonly operands: bigint[] = []
  private readonly tape: QtsTape
  private outputChunks: string[] = []
  private outputBytes = 0
  private executedTotal = 0
  private exitCode: bigint | null = null
  private error: QtsError | null = null

  constructor(
    private readonly program: CompiledProgram,
    args: bigint[],
    private readonly limits: VmLimits
  ) {
    this.tape = new QtsTape(limits.maxTapeCells)
    const main = program.functions[0]
    const slots = new Array<bigint>(main.slotCount)
    // Missing CLI args default to 0; excess args are ignored — original behavior.
    for (let i = 0; i < main.arity; i++) slots[i] = args[i] ?? 0n
    for (let j = 0; j < main.declInits.length; j++) slots[main.arity + j] = main.declInits[j]
    this.frames.push({ fnIdx: 0, slots, retAddr: -1 })
    this.pc = main.entry
  }

  step(budget: number): StepResult {
    const { instrs, functions } = this.program
    let executed = 0
    let maxDepth = this.frames.length
    while (this.status === StepStatus.running && executed < budget) {
      const ins = instrs[this.pc]
      this.pc++
      executed++
      switch (ins.op) {
        case Op.load: {
          this.push(this.frames[this.frames.length - 1].slots[ins.a], ins.spanIdx)
          break
        }
        case Op.loadTape: {
          const index = this.operands.pop() as bigint
          this.operands.push(this.tape.read(index))
          break
        }
        case Op.math: {
          const right = this.operands.pop() as bigint
          const left = this.operands.pop() as bigint
          const result = this.mathResult(ins.a, left, right, ins.spanIdx)
          if (result === null) break
          this.frames[this.frames.length - 1].slots[ins.b] = result
          this.operands.push(result)
          break
        }
        case Op.mathTape: {
          const right = this.operands.pop() as bigint
          const left = this.operands.pop() as bigint
          const index = this.operands.pop() as bigint
          const result = this.mathResult(ins.a, left, right, ins.spanIdx)
          if (result === null) break
          if (!this.writeTape(index, result, ins.spanIdx)) break
          this.operands.push(result)
          break
        }
        case Op.assign: {
          this.frames[this.frames.length - 1].slots[ins.a] = this.operands[this.operands.length - 1]
          break
        }
        case Op.assignTape: {
          const value = this.operands.pop() as bigint
          const index = this.operands.pop() as bigint
          if (!this.writeTape(index, value, ins.spanIdx)) break
          this.operands.push(value)
          break
        }
        case Op.printNum: {
          this.write(this.operands[this.operands.length - 1].toString(), ins.spanIdx)
          break
        }
        case Op.printChr: {
          const value = this.operands[this.operands.length - 1]
          if (value < 0n || value > MAX_CODE_POINT) {
            this.fail(
              QtsErrorKind.charOutOfRange,
              `$ prints Unicode code points 0..1114111 — got ${value}`,
              ins.spanIdx
            )
            break
          }
          this.write(String.fromCodePoint(Number(value)), ins.spanIdx)
          break
        }
        case Op.jle: {
          if ((this.operands.pop() as bigint) <= 0n) this.pc = ins.a
          break
        }
        case Op.jgt: {
          if ((this.operands.pop() as bigint) > 0n) this.pc = ins.a
          break
        }
        case Op.jump: {
          this.pc = ins.a
          break
        }
        case Op.pop: {
          this.operands.length -= ins.a
          break
        }
        case Op.pushZero: {
          this.push(0n, ins.spanIdx)
          break
        }
        case Op.call: {
          if (this.frames.length >= this.limits.maxFrames) {
            this.fail(
              QtsErrorKind.depthLimit,
              `recursion depth hit the ${this.limits.maxFrames.toLocaleString('en-US')}-frame limit`,
              ins.spanIdx
            )
            break
          }
          const callee = functions[ins.a]
          const slots = new Array<bigint>(callee.slotCount)
          for (let i = callee.arity - 1; i >= 0; i--) slots[i] = this.operands.pop() as bigint
          for (let j = 0; j < callee.declInits.length; j++) {
            slots[callee.arity + j] = callee.declInits[j]
          }
          this.frames.push({ fnIdx: ins.a, slots, retAddr: this.pc })
          this.pc = callee.entry
          if (this.frames.length > maxDepth) maxDepth = this.frames.length
          break
        }
        case Op.ret: {
          const frame = this.frames.pop() as Frame
          const fn = functions[frame.fnIdx]
          if (this.frames.length === 0) {
            this.status = StepStatus.halted
            this.exitCode = fn.returnSlots.length > 0 ? frame.slots[fn.returnSlots[0]] : 0n
            break
          }
          this.pc = frame.retAddr
          if (fn.returnSlots.length === 0) this.push(0n, ins.spanIdx)
          else for (const slot of fn.returnSlots) this.push(frame.slots[slot], ins.spanIdx)
          break
        }
      }
    }
    this.executedTotal += executed
    const result: StepResult = {
      status: this.status,
      executed,
      depth: this.frames.length,
      maxDepth,
    }
    if (this.error !== null) result.error = this.error
    if (this.exitCode !== null) result.exitCode = this.exitCode
    return result
  }

  private mathResult(kindIdx: number, left: bigint, right: bigint, spanIdx: number): bigint | null {
    switch (MathKindList[kindIdx]) {
      case 'add':
        return left + right
      case 'subtract':
        return left - right
      case 'multiply':
        return left * right
      case 'divide':
        if (right === 0n) return this.fail(QtsErrorKind.divisionByZero, 'division by zero', spanIdx)
        // BigInt / truncates toward zero — same sign behavior as the original's C++ i64.
        return left / right
      case 'modulo':
        if (right === 0n) return this.fail(QtsErrorKind.moduloByZero, 'modulo by zero', spanIdx)
        return left % right
    }
  }

  private push(value: bigint, spanIdx: number): void {
    if (this.operands.length >= this.limits.maxOperandStack) {
      this.fail(QtsErrorKind.operandStackLimit, 'the operand stack overflowed its limit', spanIdx)
      return
    }
    this.operands.push(value)
  }

  private write(text: string, spanIdx: number): void {
    if (this.outputBytes + text.length > this.limits.maxOutputBytes) {
      this.fail(
        QtsErrorKind.outputLimit,
        `output passed the ${this.limits.maxOutputBytes.toLocaleString('en-US')}-char limit`,
        spanIdx
      )
      return
    }
    this.outputChunks.push(text)
    this.outputBytes += text.length
  }

  private writeTape(index: bigint, value: bigint, spanIdx: number): boolean {
    if (!this.tape.write(index, value)) {
      this.fail(
        QtsErrorKind.tapeLimit,
        `the tape passed ${this.limits.maxTapeCells.toLocaleString('en-US')} written cells`,
        spanIdx
      )
      return false
    }
    return true
  }

  private fail(kind: QtsErrorKind, message: string, spanIdx: number): null {
    this.status = StepStatus.error
    const fnIdx = this.frames.length > 0 ? this.frames[this.frames.length - 1].fnIdx : 0
    this.error = qtsError(
      kind,
      message,
      this.program.spans[spanIdx],
      this.program.functions[fnIdx].name
    )
    return null
  }

  /** Output produced since the last drain. */
  drainOutput(): string {
    const text = this.outputChunks.join('')
    this.outputChunks = []
    return text
  }

  /** Span of the next instruction to execute (the error site after a failure, null once halted). */
  currentSpan(): SourceSpan | null {
    if (this.status === StepStatus.error) return this.error?.span ?? null
    if (this.status === StepStatus.halted) return null
    return this.program.spans[this.program.instrs[this.pc].spanIdx]
  }

  depth(): number {
    return this.frames.length
  }

  instructionCount(): number {
    return this.executedTotal
  }

  /** Top n frames, top-first, decoded via each function's slot table. */
  topFrames(n: number): FrameView[] {
    const views: FrameView[] = []
    for (let i = this.frames.length - 1; i >= 0 && views.length < n; i--) {
      const frame = this.frames[i]
      const fn: CompiledFunction = this.program.functions[frame.fnIdx]
      views.push({
        functionName: fn.name,
        variables: fn.slotNames.map((name, slot) => ({ name, value: frame.slots[slot] })),
      })
    }
    return views
  }

  /** Call trail, top-first, for the "main → q → y → …" readout. */
  frameNames(n: number): string[] {
    const names: string[] = []
    for (let i = this.frames.length - 1; i >= 0 && names.length < n; i--) {
      names.push(this.program.functions[this.frames[i].fnIdx].name)
    }
    return names
  }

  tapeEntries(limit?: number): TapeEntry[] {
    return this.tape.entries(limit)
  }

  tapeSize(): number {
    return this.tape.size
  }

  /** Plain data (bigint + Map are structured-clone-able) — transfers to a worker unchanged. */
  snapshot(): VmSnapshot {
    return {
      pc: this.pc,
      status: this.status,
      frames: this.frames.map((f) => ({ fnIdx: f.fnIdx, slots: [...f.slots], retAddr: f.retAddr })),
      operands: [...this.operands],
      tape: this.tape.toMap(),
      pendingOutput: this.outputChunks.join(''),
      outputBytes: this.outputBytes,
      instructionCount: this.executedTotal,
      exitCode: this.exitCode,
      error: this.error,
    }
  }
}
