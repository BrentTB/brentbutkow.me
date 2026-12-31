/** How the pulled-apart page is held: turned about each axis in degrees, and how far apart its layers are. */
export type Pose = { x: number; y: number; spread: number }

export const OPENING_POSE: Pose = { x: -18, y: 32, spread: 1 }

const MAX_TILT = 80
const MAX_SPREAD = 2.5
const DEGREES_PER_PX = 0.3

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export const turnBy = (pose: Pose, dx: number, dy: number): Pose => ({
  ...pose,
  x: clamp(pose.x - dy * DEGREES_PER_PX, -MAX_TILT, MAX_TILT),
  y: pose.y + dx * DEGREES_PER_PX,
})

export const spreadBy = (pose: Pose, amount: number): Pose => ({
  ...pose,
  spread: clamp(pose.spread + amount, 0, MAX_SPREAD),
})

const KEY_TURN_PX = 40
const KEY_SPREAD = 0.2

/** What a key does to the pose, or null if it does nothing. */
export function poseForKey(pose: Pose, key: string): Pose | null {
  switch (key) {
    case 'ArrowLeft':
      return turnBy(pose, -KEY_TURN_PX, 0)
    case 'ArrowRight':
      return turnBy(pose, KEY_TURN_PX, 0)
    case 'ArrowUp':
      return turnBy(pose, 0, -KEY_TURN_PX)
    case 'ArrowDown':
      return turnBy(pose, 0, KEY_TURN_PX)
    case '+':
    case '=':
      return spreadBy(pose, KEY_SPREAD)
    case '-':
      return spreadBy(pose, -KEY_SPREAD)
    default:
      return null
  }
}
