import { describe, expect, it } from 'vitest'
import { CORNER_WINDOW_MS, Flight, logoAt, planFlight, Room } from './bounce'

const rooms: Room[] = [
  { width: 1200, height: 700 },
  { width: 200, height: 600 },
]
const flight: Flight = { cornerAtMs: 50_000, mirrorX: false, mirrorY: false }
const corners = [
  { mirrorX: false, mirrorY: false },
  { mirrorX: true, mirrorY: false },
  { mirrorX: false, mirrorY: true },
  { mirrorX: true, mirrorY: true },
]

describe('logoAt', () => {
  it.each(rooms)('lands exactly in each of the four corners on time ($width x $height)', (room) => {
    for (const corner of corners) {
      const { x, y } = logoAt(flight.cornerAtMs, { ...flight, ...corner }, room)
      expect({ x, y }).toEqual({
        x: corner.mirrorX ? room.width : 0,
        y: corner.mirrorY ? room.height : 0,
      })
    }
  })

  it.each(rooms)('stays inside the window and moves smoothly ($width x $height)', (room) => {
    let last = logoAt(0, flight, room)
    for (let ms = 16; ms < CORNER_WINDOW_MS.to * 2; ms += 16) {
      const next = logoAt(ms, flight, room)
      expect(next.x).toBeGreaterThanOrEqual(0)
      expect(next.x).toBeLessThanOrEqual(room.width)
      expect(next.y).toBeGreaterThanOrEqual(0)
      expect(next.y).toBeLessThanOrEqual(room.height)
      expect(Math.hypot(next.x - last.x, next.y - last.y)).toBeLessThan(5)
      expect(next.bounces).toBeGreaterThanOrEqual(last.bounces)
      last = next
    }
    expect(last.bounces).toBeGreaterThan(0)
  })

  it('counts both walls when it hits the corner', () => {
    const before = logoAt(flight.cornerAtMs - 1, flight, rooms[0])
    const after = logoAt(flight.cornerAtMs + 1, flight, rooms[0])
    expect(after.bounces - before.bounces).toBe(2)
  })

  it('stays put in a window smaller than the logo', () => {
    for (const corner of corners) {
      const spot = logoAt(5000, { ...flight, ...corner }, { width: -10, height: 0 })
      expect(spot).toEqual({ x: 0, y: 0, bounces: 0 })
    }
  })
})

describe('planFlight', () => {
  it('keeps the corner hit inside its window', () => {
    expect(planFlight(() => 0).cornerAtMs).toBe(CORNER_WINDOW_MS.from)
    expect(planFlight(() => 0.999).cornerAtMs).toBeLessThan(CORNER_WINDOW_MS.to)
  })

  it('can pick any of the four corners', () => {
    const flights = [0.2, 0.8].flatMap((x) =>
      [0.2, 0.8].map((y) => {
        const rolls = [0, x, y]
        return planFlight(() => rolls.shift()!)
      })
    )
    const picked = flights.map(({ mirrorX, mirrorY }) => `${mirrorX} ${mirrorY}`)
    expect(new Set(picked).size).toBe(corners.length)
  })
})
