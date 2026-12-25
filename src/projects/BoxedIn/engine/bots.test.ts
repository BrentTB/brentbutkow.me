import { describe, expect, it } from 'vitest'
import { seededRng } from '../../../utils/rng'
import { BotStyle, Difficulty, Personality, chooseMove } from './bots'
import { FULL_TABLE, cellsOf, reachOf } from './board'
import { GameState, applyMove, createGame, isOver, settle, turnOf, winners } from './game'
import { SINGLE_SQUARE } from './pieces'
import { at, boardWith, handOfAllBut } from './test-positions'

const PERSONALITIES = Object.values(Personality)
const DIFFICULTIES = Object.values(Difficulty)

/** Plays bots against each other, one style per seat. Throws if any of them chooses an illegal move. */
function playBotGame(styles: readonly BotStyle[], seed: number, turns = Infinity): GameState {
  const rng = seededRng(seed)
  let game = createGame()
  while (!isOver(game) && game.moves.length < turns) {
    const seat = turnOf(game)
    const placement = chooseMove(game, seat, styles[seat], rng)
    const next = placement === null ? null : applyMove(game, placement)
    if (next === null) throw new Error(`seat ${seat} chose no legal move`)
    game = settle(next)
  }
  return game
}

/** Enough turns to show a game repeating itself, without paying for the hard tier's whole game again. */
const REPLAYED_TURNS = 16
/** A hard game takes about a second on an idle machine, and several on a busy one. */
const HARD_GAME_TIMEOUT_MS = 30_000

describe('every bot', () => {
  it.each(DIFFICULTIES)(
    'finishes a %s game on legal moves, the same way each time',
    (difficulty) => {
      const styles = [...PERSONALITIES, Personality.sprawler].map((personality) => ({
        personality,
        difficulty,
      }))
      const game = playBotGame(styles, 7)
      expect(game.out).toEqual([true, true, true, true])
      const opening = game.moves.slice(0, REPLAYED_TURNS)
      expect(playBotGame(styles, 7, REPLAYED_TURNS).moves).toEqual(opening)
      expect(playBotGame(styles, 8, REPLAYED_TURNS).moves).not.toEqual(opening)
    },
    HARD_GAME_TIMEOUT_MS
  )

  it.each(DIFFICULTIES)('has nothing to play at %s once its pieces are gone', (difficulty) => {
    const position = boardWith({ 0: [at(5, 5)] }, { 0: 0 })
    const style = { personality: Personality.stacker, difficulty }
    expect(chooseMove(position, 0, style, seededRng(1))).toBeNull()
  })
})

describe('Blocker', () => {
  it('covers the corners of whoever is ahead and leaves the others alone', () => {
    // Seats 1 and 2 are the same distance from seat 0, with corners it can take either way.
    const taken = { 0: [at(10, 10)], 1: [at(7, 10)], 2: [at(13, 10)] }
    const style = { personality: Personality.blocker, difficulty: Difficulty.intermediate }
    for (const [ahead, behind] of [
      [1, 2],
      [2, 1],
    ]) {
      const position = boardWith(taken, { [ahead]: handOfAllBut(SINGLE_SQUARE, 20, 19) })
      const move = chooseMove(position, 0, style, seededRng(3))
      if (move === null) throw new Error('Blocker had a move')
      const covered = (seat: number) => {
        const { isAnchor } = reachOf(position, seat)
        return cellsOf(FULL_TABLE, move).filter((cell) => isAnchor[cell] === 1).length
      }
      expect(covered(ahead)).toBeGreaterThan(0)
      expect(covered(behind)).toBe(0)
    }
  })

  it('does not waste itself on a leader who has nothing left to play', () => {
    const taken = { 0: [at(10, 10)], 1: [at(7, 10)], 2: [at(13, 10)] }
    const position = boardWith(taken, { 1: 0, 2: handOfAllBut(SINGLE_SQUARE, 20) })
    const style = { personality: Personality.blocker, difficulty: Difficulty.intermediate }
    const move = chooseMove(position, 0, style, seededRng(3))
    if (move === null) throw new Error('Blocker had a move')
    const { isAnchor } = reachOf(position, 2)
    expect(cellsOf(FULL_TABLE, move).some((cell) => isAnchor[cell] === 1)).toBe(true)
  })
})

/** Every order four seats can come in. */
const SEATINGS = [0, 1, 2, 3].flatMap((a) =>
  [0, 1, 2, 3].flatMap((b) =>
    [0, 1, 2, 3].flatMap((c) => (new Set([a, b, c]).size === 3 ? [[a, b, c, 6 - a - b - c]] : []))
  )
)

describe('difficulty', () => {
  it('wins more often a step up', () => {
    const wins = { [Difficulty.beginner]: 0, [Difficulty.intermediate]: 0 }
    SEATINGS.forEach((seating, seed) => {
      const styles = seating.map((place): BotStyle & { difficulty: keyof typeof wins } => ({
        personality: PERSONALITIES[seed % PERSONALITIES.length],
        difficulty: place < 2 ? Difficulty.beginner : Difficulty.intermediate,
      }))
      for (const seat of winners(playBotGame(styles, seed))) wins[styles[seat].difficulty]++
    })
    expect(wins[Difficulty.intermediate]).toBeGreaterThan(2 * wins[Difficulty.beginner])
  })
})

/* The balance run: `BOXED_IN_BALANCE=1 npx vitest run src/projects/BoxedIn/engine/bots.test.ts`. Kept out of
   a normal `npm test` for its length, and needed after any change to the weights. */
describe.skipIf(!process.env.BOXED_IN_BALANCE)('balance over 1,000 games', () => {
  it.each([Difficulty.beginner, Difficulty.intermediate])(
    'gives every personality 20%% to 35%% of the wins at %s',
    (difficulty) => {
      const played: Record<Personality, number> = { sprawler: 0, blocker: 0, stacker: 0 }
      const won: Record<Personality, number> = { sprawler: 0, blocker: 0, stacker: 0 }
      for (let game = 0; game < 1000; game++) {
        // Three personalities and four seats: each takes the spare seat in turn, in every seating.
        const line = [...PERSONALITIES, PERSONALITIES[game % 3]]
        const styles = SEATINGS[Math.floor(game / 3) % SEATINGS.length].map((place) => ({
          personality: line[place],
          difficulty,
        }))
        const top = winners(playBotGame(styles, game + 1))
        styles.forEach(({ personality }, seat) => {
          played[personality]++
          if (top.includes(seat)) won[personality]++
        })
      }
      for (const personality of PERSONALITIES) {
        const share = won[personality] / played[personality]
        expect(share, personality).toBeGreaterThanOrEqual(0.2)
        expect(share, personality).toBeLessThanOrEqual(0.35)
      }
    },
    120_000
  )
})
