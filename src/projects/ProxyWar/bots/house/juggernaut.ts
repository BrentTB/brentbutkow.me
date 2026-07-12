// Builds speed and dash-rams — the gun exists only to force the enemy to move into the charge.
// Ram damage now favours the faster bot, so a committed charge wins the exchange outright.

import {
  Gadget,
  type BotInitInfo,
  type BotIntents,
  type HouseBot,
  type SensorPacket,
} from '../bot-controller'
import { absoluteBearing, gunOffsetTo, steerToward } from './bot-math'

// Personality knobs (not arena rules — those come from info.rules).
const DASH_MIN = 90 // don't waste the dash point-blank
const DASH_MAX = 400 // or from so far it fizzles before contact
const AIM_TOLERANCE = 0.2
const SAY_CHANCE = 0.004

export const juggernaut: HouseBot = {
  id: 'juggernaut',
  name: 'Juggernaut',
  tagline: 'The brakes are a myth.',
  loadout: { gadget: Gadget.dash },
  create: () => {
    let info: BotInitInfo
    let wanderDir = 1
    return {
      init(botInfo) {
        info = botInfo
        wanderDir = botInfo.rand() < 0.5 ? -1 : 1
      },
      think(sensors: SensorPacket): BotIntents {
        const { self } = sensors
        const target = sensors.contacts[0]
        if (!target) return { throttle: 1, turn: 0.3 * wanderDir }

        // Point the whole chassis at the enemy — the body is the weapon.
        const aimedAtBody = Math.abs(target.bearing) < AIM_TOLERANCE
        const gunError = gunOffsetTo(self, absoluteBearing(self, target))
        const intents: BotIntents = {
          throttle: 1,
          turn: steerToward(target.bearing, 0.35),
          gunTurn: steerToward(gunError, 0.2),
          // Light chip shots to pressure the enemy into moving; the ram does the real work.
          fire: Math.abs(gunError) < AIM_TOLERANCE ? 1 : 0,
        }

        if (aimedAtBody && target.distance > DASH_MIN && target.distance < DASH_MAX) {
          intents.dash = 1
        }
        if (target.distance < DASH_MIN && info.rand() < SAY_CHANCE) {
          intents.say = 'Brace.'
        }
        return intents
      },
    }
  },
}
