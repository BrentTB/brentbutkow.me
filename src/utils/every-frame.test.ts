import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { everyFrame, MAX_STEP_SECONDS } from './every-frame'

let run: FrameRequestCallback
const cancel = vi.fn()

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    run = callback
    return 7
  })
  vi.stubGlobal('cancelAnimationFrame', cancel)
})
afterEach(() => vi.unstubAllGlobals())

it('gives the seconds between frames, and caps a long gap', () => {
  const steps: number[] = []
  everyFrame((dt) => steps.push(dt))
  run(1000)
  run(1010)
  run(9000)
  expect(steps).toEqual([0, 0.01, MAX_STEP_SECONDS])
})

it('stops when told to', () => {
  everyFrame(() => {})()
  expect(cancel).toHaveBeenCalledWith(7)
})
