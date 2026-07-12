// World-truth types. ArenaState must stay JSON-round-trippable — plain numbers/strings/booleans/
// arrays/null only, no functions, no NaN/Infinity (the invariant sweep enforces it). Bot internal
// memory is opaque and never snapshotted; resuming a sim mid-match is illegal — either play back
// retained states or re-simulate from tick 0.

export const ArenaEventType = {
  fire: 'fire',
  bulletHit: 'bulletHit',
  regain: 'regain',
  wallHit: 'wallHit',
  ram: 'ram',
  dash: 'dash',
  mineDrop: 'mineDrop',
  mineExplode: 'mineExplode',
  suddenDeath: 'suddenDeath',
  death: 'death',
} as const
export type ArenaEventType = (typeof ArenaEventType)[keyof typeof ArenaEventType]

/**
 * One event per bot whose energy changed (plus cosmetic markers like death). The accounting
 * invariant: a bot's energy delta between consecutive ticks equals the sum of its events'
 * energyDelta that tick — tests reconcile the books every tick of every golden match.
 */
export type ArenaEvent = {
  type: ArenaEventType
  botId: number // the bot this event applies to
  energyDelta: number // signed energy change applied to botId this tick (0 for cosmetic events)
  x: number
  y: number
  otherId?: number // shooter (bulletHit) / victim (regain) / ram partner
  power?: number // fire / bulletHit
}

export type BotState = {
  id: number
  x: number
  y: number
  heading: number
  gunHeading: number
  speed: number // signed; negative while reversing
  energy: number
  gunHeat: number // seconds; can fire iff exactly 0
  alive: boolean
  ramCooldown: number // ticks until ram damage can apply to this bot again
  dashCooldown: number // ticks until the bot can dash again
  mineCooldown: number // ticks until the bot can drop another mine
  // Deltas accumulated since the bot's last think — reset on think ticks, surfaced via sensors.
  tookDamage: number // enemy-caused only (bullets + ram + mines); wall/sudden-death excluded
  dealtDamage: number
  hitWall: boolean
  say: string // current speech-bubble text ('' = none); cosmetic, ignored by the sim
  sayTicksLeft: number
}

export type Mine = {
  id: number
  ownerId: number
  x: number
  y: number
  armTicksLeft: number // inert to everyone (including enemies) until this reaches 0
}

export type Bullet = {
  id: number
  ownerId: number
  x: number
  y: number
  vx: number
  vy: number
  power: number
}

export const MatchOutcome = {
  destruction: 'destruction',
  timeout: 'timeout', // match cap reached, higher energy wins
  doubleKo: 'doubleKo',
  draw: 'draw', // timeout with near-equal energy
} as const
export type MatchOutcome = (typeof MatchOutcome)[keyof typeof MatchOutcome]

export type ArenaState = {
  tick: number
  rngState: number // world SeededRandom state — lives in the state tree, never a singleton
  bots: BotState[]
  bullets: Bullet[]
  nextBulletId: number
  mines: Mine[]
  nextMineId: number
  suddenDeath: boolean
  events: ArenaEvent[] // this tick's events — renderer FX + energy accounting
  outcome: MatchOutcome | null
  winnerId: number | null
}
