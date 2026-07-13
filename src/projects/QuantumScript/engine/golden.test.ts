import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { compileSource } from './compiler'
import { QtsErrorKind } from './errors'
import { COUNTDOWN, FIBONACCI, GCD_LCM, GOLDEN_CASES, PRIME_CHECKER } from './fixtures'
import { runReference } from './reference-interpreter'
import { StepStatus, createVm } from './vm'

function runToEnd(source: string, args: bigint[], budgetPerSlice = 1_000_000) {
  const vm = createVm(compileSource(source), args)
  let output = ''
  for (;;) {
    const result = vm.step(budgetPerSlice)
    output += vm.drainOutput()
    if (result.status !== StepStatus.running) {
      return { result, output, vm }
    }
  }
}

describe('golden programs', () => {
  for (const golden of GOLDEN_CASES) {
    it(`${golden.name} — byte-identical output`, () => {
      const { result, output } = runToEnd(golden.source, golden.args)
      expect(result.status).toBe(StepStatus.halted)
      expect(output).toBe(golden.expectedOutput)
      expect(result.exitCode).toBe(golden.expectedExit)
    })
  }

  it('every original-language golden matches the reference interpreter', () => {
    for (const golden of GOLDEN_CASES.filter((g) => g.inReferenceLanguage)) {
      const ref = runReference(golden.source, golden.args)
      expect(ref.output, golden.name).toBe(golden.expectedOutput)
      expect(ref.exitCode, golden.name).toBe(golden.expectedExit)
    }
  })
})

describe('zero native recursion', () => {
  it('1,000,000-deep countdown completes (hidden JS recursion dies ~10k deep)', () => {
    const { result } = runToEnd(COUNTDOWN, [1_000_000n], 20_000_000)
    expect(result.status).toBe(StepStatus.halted)
    expect(result.exitCode).toBe(0n)
  })

  it('the depth high-water mark tracks the descent', () => {
    const vm = createVm(compileSource(COUNTDOWN), [10_000n])
    let maxDepth = 0
    for (;;) {
      const result = vm.step(5_000)
      maxDepth = Math.max(maxDepth, result.maxDepth)
      if (result.status !== StepStatus.running) break
    }
    // main + c(10000) … c(0): the peak is depth-of-recursion + the main frame.
    expect(maxDepth).toBe(10_002)
  })

  it('depthLimit fires cleanly at a small configured cap', () => {
    const vm = createVm(compileSource(COUNTDOWN), [1_000_000n], { maxFrames: 500 })
    let result = vm.step(1_000_000)
    while (result.status === StepStatus.running) result = vm.step(1_000_000)
    expect(result.status).toBe(StepStatus.error)
    expect(result.error?.kind).toBe(QtsErrorKind.depthLimit)
    expect(result.error?.span).toBeDefined()
  })
})

describe('determinism', () => {
  // The arena-critical property: any partition of step budgets yields identical execution.
  it('step(1)×k ≡ step(k): outputs, exit codes, and instruction counts match', () => {
    const program = compileSource(FIBONACCI)

    const oneShot = createVm(program, [8n])
    const oneShotResult = oneShot.step(1_000_000)
    const oneShotOutput = oneShot.drainOutput()

    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 400 }), { maxLength: 60 }), (budgets) => {
        const vm = createVm(program, [8n])
        let output = ''
        let result = vm.step(0)
        for (const budget of budgets) {
          result = vm.step(budget)
          output += vm.drainOutput()
          if (result.status !== StepStatus.running) break
        }
        while (result.status === StepStatus.running) {
          result = vm.step(97)
          output += vm.drainOutput()
        }
        expect(output).toBe(oneShotOutput)
        expect(result.exitCode).toBe(oneShotResult.exitCode)
        expect(vm.instructionCount()).toBe(oneShot.instructionCount())
      })
    )
  })

  it('fuzzed arguments agree with the recursive reference oracle', () => {
    const programs = [
      { source: PRIME_CHECKER, argCount: 1, min: 1, max: 80 },
      { source: GCD_LCM, argCount: 2, min: 1, max: 200 },
      { source: FIBONACCI, argCount: 1, min: 1, max: 15 },
    ]
    for (const { source, argCount, min, max } of programs) {
      const compiled = compileSource(source)
      fc.assert(
        fc.property(
          fc.array(fc.integer({ min, max }), { minLength: argCount, maxLength: argCount }),
          (rawArgs) => {
            const args = rawArgs.map(BigInt)
            const vm = createVm(compiled, args)
            let result = vm.step(1_000_000)
            let output = vm.drainOutput()
            while (result.status === StepStatus.running) {
              result = vm.step(1_000_000)
              output += vm.drainOutput()
            }
            const ref = runReference(source, args)
            expect(result.status).toBe(StepStatus.halted)
            expect(output).toBe(ref.output)
            expect(result.exitCode).toBe(ref.exitCode)
          }
        ),
        { numRuns: 30 }
      )
    }
  })
})
