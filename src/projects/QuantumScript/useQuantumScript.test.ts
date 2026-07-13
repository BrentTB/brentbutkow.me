import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { HELLO_WORLD, PRIME_CHECKER } from './engine/fixtures'
import { QtsErrorKind } from './engine/errors'
import { RunStatus } from './quantum-script.types'
import { parseArgsText, useQuantumScript } from './useQuantumScript'

describe('parseArgsText', () => {
  it('accepts integers split by spaces or commas', () => {
    expect(parseArgsText(' 12, -18  7 ')).toEqual({ args: [12n, -18n, 7n], error: null })
    expect(parseArgsText('')).toEqual({ args: [], error: null })
  })

  it('flags the offending token', () => {
    expect(parseArgsText('12 nope').error).toBe(`'nope' is not an integer`)
    expect(parseArgsText('1.5').error).toBe(`'1.5' is not an integer`)
  })
})

describe('useQuantumScript', () => {
  let frame: ((t: number) => void) | null = null
  let now = 0

  beforeEach(() => {
    frame = null
    now = 0
    // Capture each scheduled frame instead of running it, so tests step the loop deterministically.
    vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => {
      frame = cb
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', () => {
      frame = null
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const step = (dtMs = 16) => {
    now += dtMs
    const cb = frame
    frame = null
    act(() => cb?.(now))
  }

  it('exposes compile errors live, without running', () => {
    const { result } = renderHook(() => useQuantumScript('1.a.@5.', ''))
    expect(result.current.compileError?.kind).toBe(QtsErrorKind.numberInCode)
    expect(result.current.view.status).toBe(RunStatus.idle)
    act(() => result.current.run())
    expect(result.current.view.status).toBe(RunStatus.idle)
  })

  it('runs a program to completion through rAF slices', () => {
    const { result } = renderHook(() => useQuantumScript(HELLO_WORLD, ''))
    act(() => result.current.run())
    expect(result.current.view.status).toBe(RunStatus.running)
    for (let i = 0; i < 20 && result.current.view.status === RunStatus.running; i++) step()
    expect(result.current.view.status).toBe(RunStatus.halted)
    expect(result.current.view.output).toBe('Hello World!\n')
    expect(result.current.view.exitCode).toBe(0n)
    expect(result.current.series.count()).toBeGreaterThan(0)
  })

  it('honors a finite speed: ~speed×dt instructions per frame', () => {
    const { result } = renderHook(() => useQuantumScript(PRIME_CHECKER, '97'))
    act(() => result.current.setSpeed(100))
    act(() => result.current.run())
    step(16)
    step(1000) // one full second at 100 instr/s
    expect(result.current.view.status).toBe(RunStatus.running)
    expect(result.current.view.instructionCount).toBeGreaterThan(50)
    expect(result.current.view.instructionCount).toBeLessThan(250)
  })

  it('pause freezes, step advances exactly one instruction, run resumes', () => {
    const { result } = renderHook(() => useQuantumScript(PRIME_CHECKER, '97'))
    act(() => result.current.setSpeed(1000))
    act(() => result.current.run())
    step()
    act(() => result.current.pause())
    expect(result.current.view.status).toBe(RunStatus.paused)
    const at = result.current.view.instructionCount
    act(() => result.current.stepOnce())
    expect(result.current.view.instructionCount).toBe(at + 1)
    expect(result.current.view.currentSpan).not.toBeNull()
    act(() => result.current.run())
    expect(result.current.view.status).toBe(RunStatus.running)
  })

  it('stepping from idle creates the vm paused at the first instruction', () => {
    const { result } = renderHook(() => useQuantumScript(HELLO_WORLD, ''))
    act(() => result.current.stepOnce())
    expect(result.current.view.status).toBe(RunStatus.paused)
    expect(result.current.view.instructionCount).toBe(1)
    expect(result.current.view.trail).toEqual(['main'])
  })

  it('surfaces runtime errors with their span', () => {
    const { result } = renderHook(() => useQuantumScript('1.a1b0c.@/cab.', ''))
    act(() => result.current.run())
    for (let i = 0; i < 10 && result.current.view.status === RunStatus.running; i++) step()
    expect(result.current.view.status).toBe(RunStatus.error)
    expect(result.current.view.runtimeError?.kind).toBe(QtsErrorKind.divisionByZero)
    expect(result.current.view.runtimeError?.span).toBeDefined()
  })

  it('bad args block the run and name the token', () => {
    const { result } = renderHook(() => useQuantumScript(HELLO_WORLD, 'abc'))
    expect(result.current.argsError).toBe(`'abc' is not an integer`)
    act(() => result.current.run())
    expect(result.current.view.status).toBe(RunStatus.idle)
  })

  it('reset returns to idle and clears the series and output', () => {
    const { result } = renderHook(() => useQuantumScript(HELLO_WORLD, ''))
    act(() => result.current.run())
    for (let i = 0; i < 20 && result.current.view.status === RunStatus.running; i++) step()
    act(() => result.current.reset())
    expect(result.current.view.status).toBe(RunStatus.idle)
    expect(result.current.view.output).toBe('')
    expect(result.current.series.count()).toBe(0)
  })

  it('editing the source invalidates the finished run', () => {
    const { result, rerender } = renderHook(({ src }) => useQuantumScript(src, ''), {
      initialProps: { src: HELLO_WORLD },
    })
    act(() => result.current.run())
    for (let i = 0; i < 20 && result.current.view.status === RunStatus.running; i++) step()
    expect(result.current.view.status).toBe(RunStatus.halted)
    rerender({ src: '1...' })
    expect(result.current.view.status).toBe(RunStatus.idle)
  })

  it('run after halt starts a fresh run', () => {
    const { result } = renderHook(() => useQuantumScript(HELLO_WORLD, ''))
    act(() => result.current.run())
    for (let i = 0; i < 20 && result.current.view.status === RunStatus.running; i++) step()
    act(() => result.current.run())
    for (let i = 0; i < 20 && result.current.view.status === RunStatus.running; i++) step()
    expect(result.current.view.status).toBe(RunStatus.halted)
    expect(result.current.view.output).toBe('Hello World!\n')
  })

  it('cancels the rAF loop on unmount', () => {
    const cancel = vi.fn()
    vi.stubGlobal('cancelAnimationFrame', cancel)
    const { result, unmount } = renderHook(() => useQuantumScript(PRIME_CHECKER, '100003'))
    act(() => result.current.run())
    unmount()
    expect(cancel).toHaveBeenCalled()
  })
})
