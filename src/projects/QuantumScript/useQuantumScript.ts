import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CompileResult, tryCompile } from './engine/compiler'
import { QtsError } from './engine/errors'
import { SourceSpan } from './engine/source'
import { TapeEntry } from './engine/tape'
import { FrameView, StepResult, StepStatus, Vm, createVm } from './engine/vm'
import { DepthSeries } from './depth-series'
import { OUTPUT_VIEW_CAP } from './data'
import { RunStatus } from './quantum-script.types'

/** Slider sentinel: run as fast as the frame budget allows. */
export const MAX_SPEED = Infinity

// Adaptive rAF budget for max speed: start optimistic, back off past the frame-time target.
const INITIAL_BUDGET = 100_000
const MIN_BUDGET = 5_000
const MAX_BUDGET = 5_000_000
const TARGET_SLICE_MS = 8

const TOP_FRAMES_SHOWN = 5
const TRAIL_SHOWN = 4
const TAPE_PREVIEW = 24

export interface ParsedArgs {
  args: bigint[]
  error: string | null
}

/** Integers separated by spaces or commas; anything else is a per-token error. */
export function parseArgsText(text: string): ParsedArgs {
  const tokens = text.split(/[\s,]+/).filter((t) => t !== '')
  const args: bigint[] = []
  for (const token of tokens) {
    if (!/^-?\d+$/.test(token)) {
      return { args: [], error: `'${token}' is not an integer` }
    }
    args.push(BigInt(token))
  }
  return { args, error: null }
}

export interface QuantumScriptView {
  status: RunStatus
  /** Runtime error (compile errors are exposed separately, live while typing). */
  runtimeError: QtsError | null
  exitCode: bigint | null
  depth: number
  peakDepth: number
  instructionCount: number
  output: string
  /** Chars dropped from the front of the visible output ring. */
  outputDropped: number
  currentSpan: SourceSpan | null
  frames: FrameView[]
  /** Call trail, top-first. */
  trail: string[]
  tape: TapeEntry[]
  tapeSize: number
}

const IDLE_VIEW: QuantumScriptView = {
  status: RunStatus.idle,
  runtimeError: null,
  exitCode: null,
  depth: 0,
  peakDepth: 0,
  instructionCount: 0,
  output: '',
  outputDropped: 0,
  currentSpan: null,
  frames: [],
  trail: [],
  tape: [],
  tapeSize: 0,
}

const statusOf = (result: StepResult): RunStatus =>
  result.status === StepStatus.halted
    ? RunStatus.halted
    : result.status === StepStatus.error
      ? RunStatus.error
      : RunStatus.running

export function useQuantumScript(source: string, argsText: string) {
  const compiled: CompileResult = useMemo(() => tryCompile(source), [source])
  const parsedArgs = useMemo(() => parseArgsText(argsText), [argsText])

  const [view, setView] = useState<QuantumScriptView>(IDLE_VIEW)
  const [speed, setSpeedState] = useState<number>(MAX_SPEED)

  const series = useRef(new DepthSeries(600)).current
  const vmRef = useRef<Vm | null>(null)
  const rafRef = useRef(0)
  const runningRef = useRef(false)
  const speedRef = useRef(MAX_SPEED)
  const carryRef = useRef(0)
  const budgetRef = useRef(INITIAL_BUDGET)
  const lastTsRef = useRef<number | null>(null)
  const outputRef = useRef({ text: '', dropped: 0 })
  const peakRef = useRef(0)

  const stopLoop = useCallback(() => {
    runningRef.current = false
    cancelAnimationFrame(rafRef.current)
    lastTsRef.current = null
  }, [])

  const appendOutput = useCallback((chunk: string) => {
    if (chunk === '') return
    const out = outputRef.current
    out.text += chunk
    if (out.text.length > OUTPUT_VIEW_CAP) {
      out.dropped += out.text.length - OUTPUT_VIEW_CAP
      out.text = out.text.slice(out.text.length - OUTPUT_VIEW_CAP)
    }
  }, [])

  const publish = useCallback((status: RunStatus, result?: StepResult) => {
    const vm = vmRef.current
    if (vm === null) return
    setView({
      status,
      runtimeError: result?.error ?? null,
      exitCode: result?.exitCode ?? null,
      depth: vm.depth(),
      peakDepth: peakRef.current,
      instructionCount: vm.instructionCount(),
      output: outputRef.current.text,
      outputDropped: outputRef.current.dropped,
      currentSpan: vm.currentSpan(),
      frames: vm.topFrames(TOP_FRAMES_SHOWN),
      trail: vm.frameNames(TRAIL_SHOWN),
      tape: vm.tapeEntries(TAPE_PREVIEW),
      tapeSize: vm.tapeSize(),
    })
  }, [])

  const clearRun = useCallback(() => {
    stopLoop()
    vmRef.current = null
    series.clear()
    outputRef.current = { text: '', dropped: 0 }
    carryRef.current = 0
    budgetRef.current = INITIAL_BUDGET
    peakRef.current = 0
  }, [series, stopLoop])

  const reset = useCallback(() => {
    clearRun()
    setView(IDLE_VIEW)
  }, [clearRun])

  // Editing the source or args invalidates the live vm — drop it and go back to idle.
  useEffect(() => {
    reset()
  }, [source, argsText, reset])

  // Unmount: never leave a rAF loop alive.
  useEffect(() => stopLoop, [stopLoop])

  const ensureVm = useCallback((): Vm | null => {
    if (vmRef.current !== null) return vmRef.current
    if (!compiled.ok || parsedArgs.error !== null) return null
    clearRun()
    vmRef.current = createVm(compiled.program, parsedArgs.args)
    return vmRef.current
  }, [clearRun, compiled, parsedArgs])

  const runSlice = useCallback(
    (vm: Vm, budget: number): StepResult => {
      const before = performance.now()
      const result = vm.step(budget)
      const elapsed = performance.now() - before
      if (speedRef.current === MAX_SPEED && budget >= budgetRef.current) {
        if (elapsed > TARGET_SLICE_MS) {
          budgetRef.current = Math.max(MIN_BUDGET, Math.floor(budgetRef.current / 2))
        } else if (elapsed < TARGET_SLICE_MS / 2) {
          budgetRef.current = Math.min(MAX_BUDGET, Math.floor(budgetRef.current * 1.25))
        }
      }
      if (result.maxDepth > peakRef.current) peakRef.current = result.maxDepth
      series.push(result.depth, result.maxDepth)
      appendOutput(vm.drainOutput())
      return result
    },
    [appendOutput, series]
  )

  const loop = useCallback(
    (ts: number) => {
      const vm = vmRef.current
      if (vm === null || !runningRef.current) return
      let budget: number
      if (speedRef.current === MAX_SPEED) {
        budget = budgetRef.current
      } else {
        const dt =
          lastTsRef.current === null ? 1 / 60 : Math.min((ts - lastTsRef.current) / 1000, 0.5)
        carryRef.current += speedRef.current * dt
        budget = Math.floor(carryRef.current)
        carryRef.current -= budget
      }
      lastTsRef.current = ts
      if (budget > 0) {
        const result = runSlice(vm, budget)
        if (result.status !== StepStatus.running) {
          stopLoop()
          publish(statusOf(result), result)
          return
        }
        publish(RunStatus.running, result)
      }
      rafRef.current = requestAnimationFrame(loop)
    },
    [publish, runSlice, stopLoop]
  )

  const run = useCallback(() => {
    if (runningRef.current) return
    // Run after a finished (or failed) run starts over.
    if (view.status === RunStatus.halted || view.status === RunStatus.error) clearRun()
    const vm = ensureVm()
    if (vm === null) return
    runningRef.current = true
    publish(RunStatus.running)
    rafRef.current = requestAnimationFrame(loop)
  }, [clearRun, ensureVm, loop, publish, view.status])

  const pause = useCallback(() => {
    if (!runningRef.current) return
    stopLoop()
    publish(RunStatus.paused)
  }, [publish, stopLoop])

  const stepOnce = useCallback(() => {
    if (runningRef.current) return
    if (view.status === RunStatus.halted || view.status === RunStatus.error) clearRun()
    const vm = ensureVm()
    if (vm === null) return
    const result = runSlice(vm, 1)
    publish(result.status === StepStatus.running ? RunStatus.paused : statusOf(result), result)
  }, [clearRun, ensureVm, publish, runSlice, view.status])

  const setSpeed = useCallback((instrPerSec: number) => {
    speedRef.current = instrPerSec
    carryRef.current = 0
    setSpeedState(instrPerSec)
  }, [])

  return {
    view,
    series,
    compileError: compiled.ok ? null : compiled.error,
    program: compiled.ok ? compiled.program : null,
    argsError: parsedArgs.error,
    speed,
    setSpeed,
    run,
    pause,
    stepOnce,
    reset,
  }
}
