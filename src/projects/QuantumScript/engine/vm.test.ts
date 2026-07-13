import { describe, expect, it } from 'vitest'
import { compileSource } from './compiler'
import { QtsErrorKind } from './errors'
import { MEMO_FIB } from './fixtures'
import { StepStatus, createVm } from './vm'

function run(source: string, args: bigint[] = [], limits?: Parameters<typeof createVm>[2]) {
  const vm = createVm(compileSource(source), args, limits)
  let result = vm.step(1_000_000)
  let output = vm.drainOutput()
  while (result.status === StepStatus.running) {
    result = vm.step(1_000_000)
    output += vm.drainOutput()
  }
  return { vm, result, output }
}

describe('Vm — basics', () => {
  it('missing args default to 0 and excess args are ignored', () => {
    const { output } = run('1ab.s32.@a$s@b.', [7n, 9n, 11n])
    expect(output).toBe('7 9')
    const { output: defaulted } = run('1ab.s32.@a$s@b.', [])
    expect(defaulted).toBe('0 0')
  })

  it("main's return value is the exit code", () => {
    const { result } = run('1.a41b1c.+cab.c', [])
    expect(result.exitCode).toBe(42n)
  })

  it('BigInt math: factorial far beyond i64 (the arbitrary-precision upgrade)', () => {
    // f(x) = x-1<=0 ? 1 : x*f(x-1), with r as the scratch/result variable.
    const { output } = run('1n..@fn.\nfx.o1r.=r<-rxoo:*rxf-rxo|.r', [25n])
    expect(output).toBe('15511210043330985984000000')
  })

  it('division and modulo truncate toward zero like the original C++', () => {
    const { output } = run('1ab.q s32 r.@/qab$s@%rab.', [-7n, 2n])
    expect(output).toBe('-3 -1')
  })

  it('step(budget) pauses and resumes mid-run without losing state', () => {
    const vm = createVm(compileSource('1.a5b6c.+cab@c.'), [])
    let slices = 0
    let output = ''
    let result = vm.step(3)
    output += vm.drainOutput()
    while (result.status === StepStatus.running) {
      slices++
      result = vm.step(3)
      output += vm.drainOutput()
    }
    expect(slices).toBeGreaterThan(1)
    expect(output).toBe('11')
    expect(result.status).toBe(StepStatus.halted)
  })

  it('a finished vm reports its terminal result on further steps', () => {
    const { vm, result } = run('1...')
    expect(result.status).toBe(StepStatus.halted)
    const again = vm.step(100)
    expect(again.status).toBe(StepStatus.halted)
    expect(again.executed).toBe(0)
    expect(again.exitCode).toBe(0n)
  })
})

describe('Vm — runtime errors carry kind, span, and function name', () => {
  it('division by zero', () => {
    const { result } = run('1.a1b0c.@/cab.')
    expect(result.status).toBe(StepStatus.error)
    expect(result.error?.kind).toBe(QtsErrorKind.divisionByZero)
    expect(result.error?.functionName).toBe('main')
  })

  it('modulo by zero', () => {
    const { result } = run('1.a1b0c.@%cab.')
    expect(result.error?.kind).toBe(QtsErrorKind.moduloByZero)
  })

  it('printing a char outside the Unicode range', () => {
    const { result } = run('1.a9b.$-bba.', [])
    expect(result.error?.kind).toBe(QtsErrorKind.charOutOfRange)
  })

  it('output cap', () => {
    // f prints then recurses forever — output hits the cap long before the frame limit.
    const { result } = run('1..f.\nf.a1.@af.', [], { maxOutputBytes: 50 })
    expect(result.error?.kind).toBe(QtsErrorKind.outputLimit)
  })

  it('tape cell cap', () => {
    // f(n): write tape[n], recurse on n+1 — distinct cells forever.
    const { result } = run('1.z.fz.\nfn.o1.=_nof+non.', [], { maxTapeCells: 20, maxFrames: 1000 })
    expect(result.error?.kind).toBe(QtsErrorKind.tapeLimit)
  })
})

describe('Vm — tape semantics', () => {
  it('the tape is program-global and survives across frames', () => {
    // main writes tape[3]=9 via w, reads it back via r.
    const { output } = run('1.t3n9.wtn@rt.\nwiv..=_iv.\nri.v.=v_i.v', [])
    expect(output).toBe('9')
  })

  it('the index expression evaluates before the right-hand side', () => {
    // =_i(+iio): index reads i=2 first, then the RHS bumps i to 3 — the write lands on cell 2.
    const { vm } = run('1.i2o1.=_i+iio.', [])
    expect(vm.tapeEntries()).toEqual([{ index: 2n, value: 3n }])
  })

  it('math ops can target a tape cell', () => {
    const { vm, output } = run('1.i5a2b3.@+_iab.', [])
    expect(output).toBe('5')
    expect(vm.tapeEntries()).toEqual([{ index: 5n, value: 5n }])
  })
})

describe('Vm — multi-return semantics', () => {
  const DV = 'dab.qr./qab%rab.qr'

  it('a multi-value call in a single-value context yields its first value', () => {
    const { output } = run(`1ab..@${'d'}ab.\n${DV}`, [17n, 5n])
    expect(output).toBe('3')
  })

  it("main's exit code is its first return value", () => {
    const { result } = run('1.a7b8..ab', [])
    expect(result.exitCode).toBe(7n)
  })
})

describe('Vm — inspection', () => {
  it('reports the call trail and live variables while paused', () => {
    const vm = createVm(compileSource('1.a3.fa.\nfx.o1.<x:f-oxo|.'), [])
    // Step until at least two f frames are live.
    while (vm.depth() < 3) vm.step(1)
    const names = vm.frameNames(10)
    expect(names[names.length - 1]).toBe('main')
    expect(names[0]).toBe('f')
    const [top] = vm.topFrames(1)
    expect(top.functionName).toBe('f')
    expect(top.variables.map((v) => v.name)).toEqual(['x', 'o'])
  })

  it('currentSpan points into the source while running and is null once halted', () => {
    const vm = createVm(compileSource('1.a5.@a.'), [])
    const before = vm.currentSpan()
    expect(before).not.toBeNull()
    vm.step(1_000)
    expect(vm.currentSpan()).toBeNull()
  })

  it('snapshot is plain data and structured-clone-able', () => {
    const { vm } = run(MEMO_FIB, [10n])
    const snapshot = vm.snapshot()
    const clone = structuredClone(snapshot)
    expect(clone.status).toBe(StepStatus.halted)
    expect(clone.tape.get(10n)).toBe(55n)
    expect(clone.instructionCount).toBe(vm.instructionCount())
  })
})
