import { seededRng } from '../../../utils/rng'
import { BotStyle, Difficulty, Personality, chooseMove } from './bots'
import { Position, Table, cellCountOf } from './board'
import { PASS_WIRE, toWire } from './wire'

/** What the page asks the bot worker: a move for `seat`, choosing with a generator seeded by `seed`. */
export type BotRequest = {
  id: number
  position: Position
  seat: number
  style: BotStyle
  seed: number
}

/** The worker's reply: the move as a wire value, or a pass when the seat has none. */
export type BotResponse = {
  id: number
  move: number
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isOneOf = <T extends string>(options: Record<string, T>, value: unknown): value is T =>
  Object.values<unknown>(options).includes(value)

const isStyle = (value: unknown): value is BotStyle =>
  isRecord(value) &&
  isOneOf(Personality, value.personality) &&
  isOneOf(Difficulty, value.difficulty)

const isIntegerList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every(Number.isInteger)

const isTable = (value: unknown): value is Table =>
  isRecord(value) && Number.isInteger(value.size) && isIntegerList(value.starts)

const isPosition = (value: unknown): value is Position =>
  isRecord(value) &&
  isTable(value.table) &&
  value.cells instanceof Int8Array &&
  value.cells.length === cellCountOf(value.table) &&
  isIntegerList(value.hands) &&
  value.hands.length === value.table.starts.length

export const isBotRequest = (value: unknown): value is BotRequest =>
  isRecord(value) &&
  Number.isInteger(value.id) &&
  isPosition(value.position) &&
  typeof value.seat === 'number' &&
  value.position.hands[value.seat] !== undefined &&
  isStyle(value.style) &&
  Number.isInteger(value.seed)

export const isBotResponse = (value: unknown): value is BotResponse =>
  isRecord(value) && Number.isInteger(value.id) && Number.isInteger(value.move)

/** Works out the reply to a request. The page calls this itself where there is no worker. */
export function answerBot({ id, position, seat, style, seed }: BotRequest): BotResponse {
  const placement = chooseMove(position, seat, style, seededRng(seed))
  return { id, move: placement === null ? PASS_WIRE : toWire(position.table, placement) }
}
