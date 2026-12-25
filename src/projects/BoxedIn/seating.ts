import { GameState, turnOf } from './engine/game'
import { Personality } from './engine/bots'

/** Who holds a seat: a person at this device, or a bot of one personality. */
export const Sitter = { person: 'person', ...Personality } as const
export type Sitter = (typeof Sitter)[keyof typeof Sitter]

/** One entry per seat, clockwise from the top left. */
export type Seating = readonly Sitter[]

export const DEFAULT_SEATING: Seating = [
  Sitter.person,
  Sitter.sprawler,
  Sitter.blocker,
  Sitter.stacker,
]

export const isBot = (sitter: Sitter): sitter is Personality => sitter !== Sitter.person

export const countPeople = (seating: Seating): number =>
  seating.filter((sitter) => !isBot(sitter)).length

/** The personality fewest bots at the table have, so a new bot brings variety. */
function freshBot(seating: Seating): Personality {
  const count = (personality: Personality) =>
    seating.filter((sitter) => sitter === personality).length
  return Object.values(Personality).reduce((rarest, next) =>
    count(next) < count(rarest) ? next : rarest
  )
}

/**
 * The same table with this many people. People join in seat order and leave from the last seat, so
 * everyone who stays keeps their colour.
 */
export function withPeople(seating: Seating, people: number): Seating {
  const next = [...seating]
  while (countPeople(next) < people) next[next.findIndex(isBot)] = Sitter.person
  while (countPeople(next) > people) next[next.lastIndexOf(Sitter.person)] = freshBot(next)
  return next
}

export const withSitter = (seating: Seating, seat: number, sitter: Sitter): Seating =>
  seating.map((current, index) => (index === seat ? sitter : current))

/** The person whose turn it is, or who is up next. Prefers someone still in the game. */
export function nextPerson(game: GameState, seating: Seating): number {
  const order = seating.map((_, step) => (turnOf(game) + step) % seating.length)
  const people = order.filter((seat) => !isBot(seating[seat]))
  return people.find((seat) => !game.out[seat]) ?? people[0] ?? 0
}
