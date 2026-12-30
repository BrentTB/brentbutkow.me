import { describe, expect, it } from 'vitest'
import { CORNER_WINDOW_MS, logoAt, planFlight, Room } from './bounce'

const rooms: Room[] = [
  { width: 1200, height: 700 },
  { width: 200, height: 600 },
]
const flight = planFlight(0.5)

describe('logoAt', () => {
  it.each(rooms)('lands exactly in a corner on time ($width x $height)', (room) => {
    const { x, y } = logoAt(flight.cornerAtMs, flight, room)
    expect([0, room.width]).toContain(x)
    expect([0, room.height]).toContain(y)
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
    expect(logoAt(5000, flight, { width: -10, height: 0 })).toEqual({ x: 0, y: 0, bounces: 0 })
  })
})

describe('planFlight', () => {
  it('keeps the corner hit inside its window', () => {
    expect(planFlight(0).cornerAtMs).toBe(CORNER_WINDOW_MS.from)
    expect(planFlight(0.999).cornerAtMs).toBeLessThan(CORNER_WINDOW_MS.to)
  })
})
