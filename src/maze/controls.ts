import { Player } from './data'
import { walk } from './raycast'

export const Move = {
  forward: 'forward',
  back: 'back',
  turnLeft: 'turnLeft',
  turnRight: 'turnRight',
  left: 'left',
  right: 'right',
} as const
export type Move = (typeof Move)[keyof typeof Move]

const keys: Record<string, Move> = {
  arrowup: Move.forward,
  w: Move.forward,
  arrowdown: Move.back,
  s: Move.back,
  arrowleft: Move.turnLeft,
  arrowright: Move.turnRight,
  a: Move.left,
  d: Move.right,
}

export const moveForKey = (key: string): Move | undefined => keys[key.toLowerCase()]

/** Squares and radians a second. */
const WALK_SPEED = 2.6
const TURN_SPEED = 2.4

/** Moves the player by whatever is held down. */
export function applyMoves(player: Player, held: ReadonlySet<Move>, dt: number): Player {
  const pull = (one: Move, other: Move) => Number(held.has(one)) - Number(held.has(other))
  const forward = pull(Move.forward, Move.back)
  const side = pull(Move.right, Move.left)
  const turn = pull(Move.turnRight, Move.turnLeft)
  if (!forward && !side && !turn) return player
  return walk(player, forward * WALK_SPEED * dt, side * WALK_SPEED * dt, turn * TURN_SPEED * dt)
}

const STEP = 0.5
const STEP_TURN = Math.PI / 4

/** One press, one jump, with nothing in between. For reduced motion, and buttons pressed from a keyboard. */
export function stepOnce(player: Player, move: Move): Player {
  switch (move) {
    case Move.forward:
      return walk(player, STEP, 0, 0)
    case Move.back:
      return walk(player, -STEP, 0, 0)
    case Move.left:
      return walk(player, 0, -STEP, 0)
    case Move.right:
      return walk(player, 0, STEP, 0)
    case Move.turnLeft:
      return walk(player, 0, 0, -STEP_TURN)
    case Move.turnRight:
      return walk(player, 0, 0, STEP_TURN)
  }
}
