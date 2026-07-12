// Closes distance and lands heavy close-range shots — every miss at point blank is self-harm,
// so it bets big only where big bets pay.

import {
  Gadget,
  type BotInitInfo,
  type BotIntents,
  type HouseBot,
  type SensorPacket,
} from '../bot-controller'
import { absoluteBearing, gunOffsetTo, steerToward } from './bot-math'

// Personality knobs (not arena rules — those come from info.rules).
const POINT_BLANK = 120
const MID_RANGE = 260
const DASH_RANGE = 340 // dash to close the gap when aimed at a still-distant target
const AIM_TOLERANCE = 0.15
const SAY_CHANCE = 0.004

export const brawler: HouseBot = {
  id: 'brawler',
  name: 'Brawler',
  tagline: 'Negotiates at point-blank range.',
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

        const bodyError = target.bearing
        const gunError = gunOffsetTo(self, absoluteBearing(self, target))
        const intents: BotIntents = {
          throttle: 1,
          turn: steerToward(bodyError, 0.4),
          gunTurn: steerToward(gunError, 0.2),
        }

        // Dash straight in when pointed at a target that's still out of brawling range.
        if (Math.abs(bodyError) < 0.3 && target.distance > DASH_RANGE && self.dashCooldown === 0) {
          intents.dash = 1
        }

        if (Math.abs(gunError) < AIM_TOLERANCE) {
          intents.fire =
            target.distance < POINT_BLANK
              ? info.rules.maxFirePower
              : target.distance < MID_RANGE
                ? 2
                : 1
        }

        if (target.distance < POINT_BLANK && info.rand() < SAY_CHANCE) {
          intents.say = 'Personal space is a myth.'
        }
        return intents
      },
    }
  },
}
