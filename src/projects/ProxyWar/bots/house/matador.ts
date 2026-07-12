// Counterpuncher. Holds a side-on stance at mid range and watches the enemy's energy: a sudden
// drop means the enemy just fired (or got hit), so it dash-jukes sideways to slip the shot, then
// answers with a light counter. Beats slow heavy shooters; loses to anyone already at point blank.

import {
  Gadget,
  type BotInitInfo,
  type BotIntents,
  type HouseBot,
  type SensorPacket,
} from '../bot-controller'
import { clamp } from '../../engine/math/vec'
import { gunOffsetTo, leadAim, nearWall, offsetToCenter, steerToward } from './bot-math'

// Personality knobs (not arena rules — those come from info.rules).
const STANDOFF = 220
const FIRE_POWER = 1
const AIM_TOLERANCE = 0.1
const FIRE_TELL = 0.4 // enemy energy drop (per think) that reads as "a shot is coming"
const WALL_MARGIN = 80
const SAY_CHANCE = 0.004

export const matador: HouseBot = {
  id: 'matador',
  name: 'Matador',
  tagline: 'Olé.',
  loadout: { gadget: Gadget.dash },
  create: () => {
    let info: BotInitInfo
    let strafeDir = 1
    let lastEnemyEnergy = Infinity
    return {
      init(botInfo) {
        info = botInfo
        strafeDir = botInfo.rand() < 0.5 ? -1 : 1
        lastEnemyEnergy = Infinity
      },
      think(sensors: SensorPacket): BotIntents {
        const { self } = sensors
        const rules = info.rules
        const target = sensors.contacts[0]
        if (!target) {
          lastEnemyEnergy = Infinity
          return { throttle: 0.5, turn: 0.2 * strafeDir }
        }

        // An enemy energy drop reads as incoming fire only if WE didn't cause it — otherwise the
        // matador would juke at its own landed shots (the dealtDamage sensor disambiguates). The
        // isFinite guard skips the very first read, where there's no prior energy to compare to.
        const enemyFired =
          Number.isFinite(lastEnemyEnergy) &&
          target.energy < lastEnemyEnergy - FIRE_TELL &&
          self.dealtDamage === 0
        lastEnemyEnergy = target.energy

        const wall = nearWall(self, info.arena, WALL_MARGIN)
        if (wall && self.hitWall) strafeDir = -strafeDir

        // Side-on stance so the body already points across the enemy's line — a dash then becomes
        // a sideways juke rather than a charge. Tilt in/out to hold the standoff distance.
        const radialError = clamp((target.distance - STANDOFF) / STANDOFF, -1, 1)
        const bodyOffset = wall
          ? offsetToCenter(self, info.arena)
          : target.bearing - strafeDir * ((Math.PI / 2) * (1 - radialError))

        const bulletSpeed = rules.bulletSpeedBase - rules.bulletSpeedPerPower * FIRE_POWER
        const gunError = gunOffsetTo(self, leadAim(self, target, bulletSpeed))

        return {
          throttle: 1,
          turn: steerToward(bodyOffset, 0.3),
          gunTurn: steerToward(gunError, 0.15),
          fire: Math.abs(gunError) < AIM_TOLERANCE ? FIRE_POWER : 0,
          // Juke only when a shot reads as incoming and the body is roughly side-on (a dash
          // straight at the enemy would be suicide against a shooter).
          dash: enemyFired && !wall && self.dashCooldown === 0 ? 1 : 0,
          say: enemyFired && info.rand() < SAY_CHANCE * 8 ? 'Olé.' : undefined,
        }
      },
    }
  },
}
