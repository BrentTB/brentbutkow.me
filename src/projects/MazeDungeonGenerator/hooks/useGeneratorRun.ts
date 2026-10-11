import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_SPEED, MAX_CATCH_UP_SECONDS, STATS_INTERVAL } from '../data'

/** Anything that can be run a step at a time: `advance` returns false once there is nothing left. */
export type Runner = { advance(): boolean }

type GeneratorRunOptions = {
  /** Replace the array to start again: the run resets whenever its identity changes. */
  runners: readonly Runner[]
  /** Steps per second at 1x. */
  stepsPerSecond: number
  /** Paints the current state. Called on frames where something changed. */
  draw(): void
  /** Whether a fresh set of runners waits for Play instead of starting straight away. */
  startPaused: boolean
}

export type GeneratorRun = {
  isPaused: boolean
  isFinished: boolean
  speed: number
  togglePause(): void
  setSpeed(rate: number): void
  /** One step on every runner, for the paused Step button. */
  stepOnce(): void
  /** Runs everything that is left at once. */
  finish(): void
  /** Repaints on the next frame, for changes made outside the loop (a marker drag, a resize). */
  redraw(): void
  /** Bumps a few times a second while running, so counters read off the runners stay current. */
  version: number
}

/**
 * Drives one or more runners off a single animation frame loop, all at the same pace, so a race is fair.
 * Steps owed are kept as a fraction between frames, which lets a slow speed take one step every few frames.
 */
export function useGeneratorRun({
  runners,
  stepsPerSecond,
  draw,
  startPaused,
}: GeneratorRunOptions): GeneratorRun {
  const [isPaused, setIsPaused] = useState(startPaused)
  const [isFinished, setIsFinished] = useState(false)
  const [speed, setSpeedState] = useState(DEFAULT_SPEED)
  const [version, setVersion] = useState(0)

  // The loop reads everything through refs, so pausing or changing speed never restarts it.
  const runnersRef = useRef(runners)
  const pausedRef = useRef(isPaused)
  const finishedRef = useRef(false)
  const rateRef = useRef(stepsPerSecond * speed)
  const drawRef = useRef(draw)
  const dirtyRef = useRef(true)
  drawRef.current = draw
  rateRef.current = stepsPerSecond * speed

  const bump = useCallback(() => setVersion((value) => value + 1), [])

  const markFinished = useCallback(() => {
    finishedRef.current = true
    pausedRef.current = true
    setIsFinished(true)
    setIsPaused(true)
  }, [])

  /** Advances every runner `count` times; returns whether any of them still has work left. */
  const stepAll = useCallback((count: number) => {
    let running = false
    for (const runner of runnersRef.current) {
      let taken = 0
      while (taken < count && runner.advance()) taken++
      if (taken === count) running = true
    }
    return running
  }, [])

  useEffect(() => {
    runnersRef.current = runners
    finishedRef.current = false
    pausedRef.current = startPaused
    dirtyRef.current = true
    setIsFinished(false)
    setIsPaused(startPaused)
    bump()
    // `startPaused` is read once per set of runners, not tracked: changing it alone should not restart a run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runners, bump])

  useEffect(() => {
    let frame = 0
    let last: number | null = null
    let owed = 0
    let lastStats = 0

    const tick = (now: number) => {
      const elapsed = last === null ? 0 : (now - last) / 1000
      last = now

      if (!pausedRef.current && !finishedRef.current) {
        const rate = rateRef.current
        owed = Math.min(owed + elapsed * rate, Math.max(1, rate * MAX_CATCH_UP_SECONDS))
        const whole = Math.floor(owed)
        if (whole > 0) {
          owed -= whole
          dirtyRef.current = true
          if (!stepAll(whole)) markFinished()
        }
        if (now - lastStats >= STATS_INTERVAL) {
          lastStats = now
          bump()
        }
      } else {
        owed = 0
      }

      if (dirtyRef.current) {
        dirtyRef.current = false
        drawRef.current()
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [stepAll, markFinished, bump])

  const togglePause = useCallback(() => {
    if (finishedRef.current) return
    pausedRef.current = !pausedRef.current
    setIsPaused(pausedRef.current)
  }, [])

  const stepOnce = useCallback(() => {
    if (finishedRef.current) return
    if (!stepAll(1)) markFinished()
    dirtyRef.current = true
    bump()
  }, [stepAll, markFinished, bump])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    while (stepAll(1)) {
      // Every step still happens, in order; there is just nothing drawn in between.
    }
    markFinished()
    dirtyRef.current = true
    bump()
  }, [stepAll, markFinished, bump])

  const redraw = useCallback(() => {
    dirtyRef.current = true
    bump()
  }, [bump])

  const setSpeed = useCallback((rate: number) => setSpeedState(rate), [])

  return { isPaused, isFinished, speed, togglePause, setSpeed, stepOnce, finish, redraw, version }
}
