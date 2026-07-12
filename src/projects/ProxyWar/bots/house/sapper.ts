// Kites away and seeds its retreat line with mines, looping chasers through the field. Mines are
// invisible to the enemy's sensors, so a bot that just follows you eats them; the counter is to
// stop chasing and out-range it, which is exactly what the Longshot does.

import {
  Gadget,
  type BotInitInfo,
  type BotIntents,
  type HouseBot,
  type SensorPacket,
} from '../bot-controller'
import { normalizeAngle } from '../../engine/math/det-trig'
import { gunOffsetTo, leadAim, nearWall, offsetToCenter, steerToward } from './bot-math'

// Personality knobs (not arena rules — those come from info.rules).
const FIRE_POWER = 1
const AIM_TOLERANCE = 0.12
const WALL_MARGIN = 90
const SAY_CHANCE = 0.004

export const sapper: HouseBot = {
  id: 'sapper',
  name: 'Sapper',
  tagline: 'Mind the gap you just ran through.',
  loadout: { gadget: Gadget.mines },
  create: () => {
    let info: BotInitInfo
    return {
      init(botInfo) {
        info = botInfo
      },
      think(sensors: SensorPacket): BotIntents {
        const { self } = sensors
        const rules = info.rules
        const target = sensors.contacts[0]
        if (!target) return { throttle: 0.5 }

        // Flee: point the body away from the enemy so dropped mines land between the two of them.
        // A wall ahead would stop the retreat dead, so peel toward centre when pinned.
        const away = normalizeAngle(target.bearing + Math.PI)
        const fleeOffset = nearWall(self, info.arena, WALL_MARGIN)
          ? offsetToCenter(self, info.arena)
          : away

        // Turret still tracks the chaser behind for opportunistic shots.
        const bulletSpeed = rules.bulletSpeedBase - rules.bulletSpeedPerPower * FIRE_POWER
        const gunError = gunOffsetTo(self, leadAim(self, target, bulletSpeed))

        return {
          throttle: 1,
          turn: steerToward(fleeOffset, 0.4),
          gunTurn: steerToward(gunError, 0.15),
          fire: Math.abs(gunError) < AIM_TOLERANCE ? FIRE_POWER : 0,
          // Lay a mine whenever there's room under the cap and the chaser is close enough to be
          // herded into it. Engine gates cost/cooldown/cap; this just expresses intent.
          dropMine: self.mineCount < rules.maxMines && target.distance < 260 ? 1 : 0,
          say: info.rand() < SAY_CHANCE ? 'Watch your step.' : undefined,
        }
      },
    }
  },
}
