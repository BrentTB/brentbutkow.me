import { expect, it } from 'vitest'
import { OPENING_POSE, poseForKey, spreadBy, turnBy } from './pose'

it('turns with a drag, all the way round but never over the top', () => {
  expect(turnBy(OPENING_POSE, 10, 0).y).toBeGreaterThan(OPENING_POSE.y)
  expect(turnBy(OPENING_POSE, 5000, 0).y).toBeGreaterThan(360)
  const over = turnBy(OPENING_POSE, 0, -5000)
  expect(turnBy(over, 0, -5000)).toEqual(over)
  expect(over.x).toBeLessThan(90)
})

it('spreads the layers between flat and a limit', () => {
  expect(spreadBy(OPENING_POSE, -100).spread).toBe(0)
  const widest = spreadBy(OPENING_POSE, 100)
  expect(spreadBy(widest, 1)).toEqual(widest)
})

it('does with keys what a drag and a scroll do', () => {
  expect(poseForKey(OPENING_POSE, 'ArrowRight')!.y).toBeGreaterThan(OPENING_POSE.y)
  expect(poseForKey(OPENING_POSE, 'ArrowUp')!.x).toBeGreaterThan(OPENING_POSE.x)
  expect(poseForKey(OPENING_POSE, '+')!.spread).toBeGreaterThan(OPENING_POSE.spread)
  expect(poseForKey(OPENING_POSE, '-')!.spread).toBeLessThan(OPENING_POSE.spread)
  expect(poseForKey(OPENING_POSE, 'a')).toBeNull()
})
