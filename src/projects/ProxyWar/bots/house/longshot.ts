// Holds long range and lands heavy, slow, fully-led shots. Retreats the moment anything closes,
// so it never walks into a minefield and never lets a brawler reach point blank — but its shells
// are slow enough that a dedicated dodger can read and sidestep them.

import {
  Gadget,
  type BotInitInfo,
  type BotIntents,
  type HouseBot,
  type SensorPacket,
} from '../bot-controller'
import { gunOffsetTo, leadAim, nearWall, offsetToCenter, steerToward } from './bot-math'

// Personality knobs (not arena rules — those come from info.rules). SNIPE_RANGE is exported so
// the band-holding behavioral test tracks retunes instead of hardcoding a stale copy.
export const SNIPE_RANGE = 380
const RETREAT_BAND = 60 // hysteresis so it isn't twitching in and out of retreat
const AIM_TOLERANCE = 0.06 // heavy shots are precious — only fire when genuinely lined up
const WALL_MARGIN = 80
const SAY_CHANCE = 0.004

export const longshot: HouseBot = {
  id: 'longshot',
  name: 'Longshot',
  tagline: 'Keeps its distance. Keeps its aim.',
  loadout: { gadget: Gadget.none },
  create: () => {
    let info: BotInitInfo
    let strafeDir = 1
    return {
      init(botInfo) {
        info = botInfo
        strafeDir = botInfo.rand() < 0.5 ? -1 : 1
      },
      think(sensors: SensorPacket): BotIntents {
        const { self } = sensors
        const rules = info.rules
        const target = sensors.contacts[0]
        if (!target) return { throttle: 0.3, turn: 0.2 * strafeDir }

        const wall = nearWall(self, info.arena, WALL_MARGIN)
        if (wall && self.hitWall) strafeDir = -strafeDir

        // Retreat when the enemy is inside the band, otherwise strafe gently to stay a moving
        // target while holding range. Peel to centre if a wall is behind the retreat.
        let bodyOffset: number
        let throttle: number
        if (target.distance < SNIPE_RANGE - RETREAT_BAND) {
          bodyOffset = wall ? offsetToCenter(self, info.arena) : Math.PI + target.bearing
          throttle = 1
        } else {
          bodyOffset = target.bearing - strafeDir * (Math.PI / 2)
          throttle = 0.35
        }

        const bulletSpeed = rules.bulletSpeedBase - rules.bulletSpeedPerPower * rules.maxFirePower
        const gunError = gunOffsetTo(self, leadAim(self, target, bulletSpeed))

        return {
          throttle,
          turn: steerToward(bodyOffset, 0.4),
          gunTurn: steerToward(gunError, 0.12),
          fire: Math.abs(gunError) < AIM_TOLERANCE ? rules.maxFirePower : 0,
          say: info.rand() < SAY_CHANCE ? 'Hold still.' : undefined,
        }
      },
    }
  },
}
