// Circles a mid-range band and pecks with light, fast shots aimed with linear lead — the
// counter-style to Brawler's rush.

import {
  Gadget,
  type BotInitInfo,
  type BotIntents,
  type HouseBot,
  type SensorPacket,
} from '../bot-controller'
import { clamp } from '../../engine/math/vec'
import { gunOffsetTo, leadAim, nearWall, offsetToCenter, steerToward } from './bot-math'

// Personality knobs (not arena rules — those come from info.rules). ORBIT_DISTANCE is exported
// so the band-holding behavioral test tracks retunes instead of hardcoding a stale copy.
export const ORBIT_DISTANCE = 250
const FIRE_POWER = 1
const AIM_TOLERANCE = 0.1
const SAY_CHANCE = 0.004
const WALL_MARGIN = 80

export const orbiter: HouseBot = {
  id: 'orbiter',
  name: 'Orbiter',
  tagline: 'You are the moon now.',
  loadout: { gadget: Gadget.none },
  create: () => {
    let info: BotInitInfo
    let orbitDir = 1
    return {
      init(botInfo) {
        info = botInfo
        orbitDir = botInfo.rand() < 0.5 ? -1 : 1
      },
      think(sensors: SensorPacket): BotIntents {
        const { self } = sensors
        const rules = info.rules

        const target = sensors.contacts[0]
        if (!target) return { throttle: 0.6, turn: 0.25 * orbitDir }

        // Perpendicular travel, tilted toward/away from the target to hold the band. Walls stop
        // a bot dead, so near one the orbit yields to a steer back toward the arena centre.
        const wall = nearWall(self, info.arena, WALL_MARGIN)
        if (wall && self.hitWall) orbitDir = -orbitDir
        const radialError = clamp((target.distance - ORBIT_DISTANCE) / ORBIT_DISTANCE, -1, 1)
        const desiredOffset = wall
          ? offsetToCenter(self, info.arena)
          : target.bearing - orbitDir * ((Math.PI / 2) * (1 - radialError))

        const bulletSpeed = rules.bulletSpeedBase - rules.bulletSpeedPerPower * FIRE_POWER
        const gunError = gunOffsetTo(self, leadAim(self, target, bulletSpeed))

        return {
          throttle: 1,
          turn: steerToward(desiredOffset, 0.3),
          gunTurn: steerToward(gunError, 0.15),
          fire: Math.abs(gunError) < AIM_TOLERANCE ? FIRE_POWER : 0,
          say: info.rand() < SAY_CHANCE ? 'Round and round we go.' : undefined,
        }
      },
    }
  },
}
