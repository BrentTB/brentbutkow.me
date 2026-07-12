// THE seam. Two methods, three data types, all plain numbers — this is the contract the future
// QuantumScript VM builds against (docs/specs/proxy-war.md §1.3). Do not widen it casually.
// Angles: radians, 0 = +x, clockwise-positive (canvas convention).

import type { ArenaRules } from '../data'

export type BotIntents = {
  throttle?: number // [-1, 1] target speed fraction; sign = forward/reverse
  turn?: number // [-1, 1] fraction of max body turn rate
  gunTurn?: number // [-1, 1] fraction of max gun turn rate
  fire?: number // 0/undefined = hold; else clamped to [0.5, 3], fires iff gunHeat === 0
  dash?: number // >0 = dash along heading iff off cooldown; ignored unless the loadout grants it
  dropMine?: number // >0 = drop a mine at the rear; ignored unless the loadout grants it
  say?: string // ≤ 32 chars, cosmetic speech bubble; ignored by the sim
}

export type SelfSense = {
  x: number
  y: number
  heading: number
  gunHeading: number
  speed: number // signed; negative while reversing
  energy: number
  gunHeat: number // seconds until the gun can fire
  dashCooldown: number // seconds until you can dash again (0 = ready)
  mineCount: number // your own mines currently on the field (armed + arming)
  tookDamage: number // damage received since last think
  dealtDamage: number // damage your bullets landed since last think
  hitWall: boolean // touched a wall since last think
}

export type RadarContact = {
  id: number // opponent's stable slot index for this match
  bearing: number // [-π, π] relative to YOUR heading — no trig needed to turn toward it
  distance: number
  heading: number // their absolute heading
  speed: number
  energy: number // watch this drop to detect incoming fire
}

export type SensorPacket = {
  tick: number
  timeLeft: number // seconds until the match cap
  self: SelfSense
  contacts: RadarContact[] // nearest-first, living opponents only (≤ rules.maxContacts)
}

export type BotInitInfo = {
  selfId: number
  arena: {
    width: number
    height: number
    tickRate: number
    thinkInterval: number
    matchSeconds: number
  }
  rules: ArenaRules // readonly tuning table — bots read constants, never hardcode them
  rand: () => number // [0,1); your private seeded stream — the ONLY legal randomness
}

export type BotController = {
  init(info: BotInitInfo): void // fresh state per match
  think(sensors: SensorPacket): BotIntents
}

type BotFactory = () => BotController // house bots register factories, never instances

// The one gadget slot on top of the universal gun. The sanitizer zeroes any gadget intent the
// loadout doesn't grant, so an off-loadout dash/dropMine is a no-op, never an error.
export const Gadget = { none: 'none', dash: 'dash', mines: 'mines' } as const
export type Gadget = (typeof Gadget)[keyof typeof Gadget]

type BotLoadout = { gadget: Gadget }

export type HouseBot = {
  id: string
  name: string
  tagline: string
  create: BotFactory
  loadout?: BotLoadout // omitted = Gadget.none
}

/** A bot's granted gadget, defaulting to none. */
export function gadgetOf(bot: Pick<HouseBot, 'loadout'>): Gadget {
  return bot.loadout?.gadget ?? Gadget.none
}
