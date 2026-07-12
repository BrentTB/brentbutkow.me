import type { HouseBot } from '../bot-controller'
import { sittingDuck } from './sitting-duck'
import { brawler } from './brawler'
import { orbiter } from './orbiter'
import { juggernaut } from './juggernaut'
import { sapper } from './sapper'
import { longshot } from './longshot'
import { matador } from './matador'

// The counter-wheel, in a legible order; Sitting Duck stays last as the inert dummy.
export const HOUSE_BOTS: HouseBot[] = [
  brawler,
  orbiter,
  juggernaut,
  sapper,
  longshot,
  matador,
  sittingDuck,
]

export function getHouseBot(id: string): HouseBot | null {
  return HOUSE_BOTS.find((bot) => bot.id === id) ?? null
}
