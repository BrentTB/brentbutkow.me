import { describe, it, expect } from 'vitest'
import { buildSensorPacket } from './sensors'
import { ARENA_RULES } from '../data'
import { makeBot, makeState } from './test-fixtures'

describe('buildSensorPacket', () => {
  it('computes bearing relative to the bot heading (canvas convention, clockwise-positive)', () => {
    const state = makeState({
      bots: [makeBot({ id: 0, x: 100, y: 100, heading: 0 }), makeBot({ id: 1, x: 200, y: 100 })],
    })
    expect(buildSensorPacket(state, 0).contacts[0].bearing).toBeCloseTo(0, 6)

    const below = makeState({
      bots: [makeBot({ id: 0, x: 100, y: 100, heading: 0 }), makeBot({ id: 1, x: 100, y: 200 })],
    })
    expect(buildSensorPacket(below, 0).contacts[0].bearing).toBeCloseTo(Math.PI / 2, 6)

    const turned = makeState({
      bots: [
        makeBot({ id: 0, x: 100, y: 100, heading: Math.PI / 2 }),
        makeBot({ id: 1, x: 100, y: 200 }),
      ],
    })
    expect(buildSensorPacket(turned, 0).contacts[0].bearing).toBeCloseTo(0, 6)
  })

  it('wraps bearing across the ±π seam', () => {
    const state = makeState({
      bots: [makeBot({ id: 0, x: 200, y: 100, heading: 0 }), makeBot({ id: 1, x: 100, y: 100 })],
    })
    expect(Math.abs(buildSensorPacket(state, 0).contacts[0].bearing)).toBeCloseTo(Math.PI, 5)
  })

  it('sorts contacts nearest-first, skips the dead, caps at maxContacts', () => {
    const state = makeState({
      bots: [
        makeBot({ id: 0, x: 100, y: 100 }),
        makeBot({ id: 1, x: 500, y: 100 }),
        makeBot({ id: 2, x: 200, y: 100 }),
        makeBot({ id: 3, x: 150, y: 100, alive: false }),
        makeBot({ id: 4, x: 300, y: 100 }),
        makeBot({ id: 5, x: 400, y: 100 }),
      ],
    })
    const contacts = buildSensorPacket(state, 0).contacts
    expect(contacts).toHaveLength(ARENA_RULES.maxContacts)
    expect(contacts.map((c) => c.id)).toEqual([2, 4, 5])
  })

  it('surfaces the self-sense deltas and clock', () => {
    const state = makeState({
      tick: 600,
      bots: [
        makeBot({ id: 0, tookDamage: 7, dealtDamage: 3.5, hitWall: true, gunHeat: 0.2 }),
        makeBot({ id: 1, x: 700 }),
      ],
    })
    const packet = buildSensorPacket(state, 0)
    expect(packet.tick).toBe(600)
    expect(packet.timeLeft).toBeCloseTo((ARENA_RULES.matchTicks - 600) / ARENA_RULES.tickRate, 10)
    expect(packet.self).toMatchObject({
      tookDamage: 7,
      dealtDamage: 3.5,
      hitWall: true,
      gunHeat: 0.2,
      energy: ARENA_RULES.startEnergy,
    })
  })

  it('reports dash cooldown in seconds and counts only the bot’s own mines', () => {
    const state = makeState({
      bots: [makeBot({ id: 0, dashCooldown: 90 }), makeBot({ id: 1, x: 700 })],
      mines: [
        { id: 0, ownerId: 0, x: 200, y: 200, armTicksLeft: 0 },
        { id: 1, ownerId: 0, x: 250, y: 250, armTicksLeft: 30 },
        { id: 2, ownerId: 1, x: 600, y: 300, armTicksLeft: 0 },
      ],
    })
    const self = buildSensorPacket(state, 0).self
    expect(self.dashCooldown).toBeCloseTo(90 / ARENA_RULES.tickRate, 10)
    expect(self.mineCount).toBe(2)
  })

  it('never puts mines in the contact list', () => {
    const state = makeState({
      bots: [makeBot({ id: 0, x: 100, y: 300 }), makeBot({ id: 1, x: 700, y: 300 })],
      mines: [{ id: 0, ownerId: 1, x: 120, y: 300, armTicksLeft: 0 }],
    })
    const contacts = buildSensorPacket(state, 0).contacts
    expect(contacts).toHaveLength(1) // only the enemy bot, never the mine
    expect(contacts[0].id).toBe(1)
  })
})
