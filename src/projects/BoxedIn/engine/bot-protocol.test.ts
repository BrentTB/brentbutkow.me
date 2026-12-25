import { describe, expect, it } from 'vitest'
import { seededRng } from '../../../utils/rng'
import { BotRequest, answerBot, isBotRequest, isBotResponse } from './bot-protocol'
import { Difficulty, Personality, chooseMove } from './bots'
import { createGame } from './game'
import { FULL_TABLE } from './board'
import { PASS_WIRE, fromWire } from './wire'

const { table, cells, hands } = createGame()
const request: BotRequest = {
  id: 4,
  position: { table, cells, hands },
  seat: 1,
  style: { personality: Personality.sprawler, difficulty: Difficulty.intermediate },
  seed: 9,
}

describe('the bot worker protocol', () => {
  it('accepts a sound request and refuses broken ones', () => {
    expect(isBotRequest(request)).toBe(true)
    const broken = [
      null,
      { ...request, seat: 4 },
      { ...request, seed: 'nine' },
      { ...request, style: { ...request.style, personality: 'gambler' } },
      { ...request, position: { ...request.position, cells: new Int8Array(3) } },
      { ...request, position: { ...request.position, hands: [1, 2] } },
    ]
    for (const value of broken) expect(isBotRequest(value)).toBe(false)
  })

  it('answers with the move the bot would choose on this thread', () => {
    const reply = answerBot(request)
    expect(isBotResponse(reply)).toBe(true)
    expect(reply.id).toBe(request.id)
    expect(fromWire(FULL_TABLE, reply.move)).toEqual(
      chooseMove(request.position, request.seat, request.style, seededRng(request.seed))
    )
  })

  it('answers with a pass when the seat has nothing to play', () => {
    const empty = { ...request, position: { ...request.position, hands: [0, 0, 0, 0] } }
    expect(answerBot(empty).move).toBe(PASS_WIRE)
  })
})
