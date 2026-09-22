import { describe, it, expect, beforeEach } from 'vitest'
import { drawMoveOrder, drawPathPreview } from './move-path'
import { heatColor } from './heat-color'
import { createCamera, centerCameraOn } from './camera'
import { createShip } from '../engine/entities/entity-creator'
import { PATH, WORLD_SIZE } from '../data'
import { ShipKind } from '../engine/types'
import type { Ship, Vec2 } from '../engine/types'

// A recording 2D context: enough of the canvas API for these overlays, with the
// calls kept so a test can assert what was actually drawn.
type Call = { op: string; args: number[] }
function recordingCtx() {
  const calls: Call[] = []
  const style: Record<string, unknown> = {}
  const ctx = new Proxy(
    {},
    {
      get: (_t, prop) => {
        if (typeof prop === 'string' && prop in style) return style[prop]
        return (...args: number[]) => calls.push({ op: String(prop), args })
      },
      set: (_t, prop, value) => {
        style[String(prop)] = value
        calls.push({ op: `set:${String(prop)}`, args: [] })
        return true
      },
    }
  ) as unknown as CanvasRenderingContext2D
  return { ctx, calls, style }
}

// zoom 1 keeps the screen-space assertions readable; createCamera derives its
// own zoom from the viewport size.
const cameraAt = (target: Vec2) => centerCameraOn({ ...createCamera(800, 600), zoom: 1 }, target)
const camera = () => cameraAt({ x: 1300, y: 1300 })

function shipWithOrder(points: Vec2[], index = 0): Ship {
  return {
    ...createShip(ShipKind.fighter, WORLD_SIZE),
    pos: { x: 1300, y: 1300 },
    moveOrder: { points, index },
  }
}

describe('drawMoveOrder', () => {
  let rec: ReturnType<typeof recordingCtx>
  beforeEach(() => {
    rec = recordingCtx()
  })

  it('draws nothing when the ship has no order', () => {
    drawMoveOrder(rec.ctx, createShip(ShipKind.fighter, WORLD_SIZE), camera())
    expect(rec.calls.some((c) => c.op === 'stroke')).toBe(false)
  })

  it('draws only the waypoints still ahead of the ship', () => {
    const points = [
      { x: 1300, y: 1300 },
      { x: 1400, y: 1300 },
      { x: 1500, y: 1300 },
      { x: 1600, y: 1300 },
    ]
    drawMoveOrder(rec.ctx, shipWithOrder(points, 2), camera())
    // Two remaining waypoints, plus the endpoint pip's own subpath.
    expect(rec.calls.filter((c) => c.op === 'lineTo')).toHaveLength(2)
  })

  it('keeps the line intact across the world wrap seam', () => {
    // Ship just inside the right edge with waypoints just past it, which wrap to
    // near-zero coordinates. Transforming each one independently would fling the
    // line a whole world to the left; the offsets must stay small and positive.
    const ship = {
      ...shipWithOrder([{ x: 40, y: 1300 }], 0),
      pos: { x: WORLD_SIZE.x - 40, y: 1300 },
    }
    drawMoveOrder(rec.ctx, ship, cameraAt(ship.pos))
    const start = rec.calls.find((c) => c.op === 'moveTo')!
    const end = rec.calls.find((c) => c.op === 'lineTo')!
    expect(end.args[0] - start.args[0]).toBeCloseTo(80, 4)
  })
})

describe('drawPathPreview', () => {
  let rec: ReturnType<typeof recordingCtx>
  beforeEach(() => {
    rec = recordingCtx()
  })

  const ship = () => ({ ...createShip(ShipKind.fighter, WORLD_SIZE), pos: { x: 1300, y: 1300 } })

  it('ignores a stroke too short to be a path', () => {
    drawPathPreview(rec.ctx, ship(), camera(), [{ x: 0, y: 0 }])
    expect(rec.calls.some((c) => c.op === 'stroke')).toBe(false)
  })

  it('anchors the stroke to the ship rather than to the raw press point', () => {
    // The camera chases the ship mid-draw, so the preview must sit where the
    // order will actually run, not where the finger first went down.
    drawPathPreview(rec.ctx, ship(), camera(), [
      { x: 500, y: 500 },
      { x: 560, y: 500 },
    ])
    const start = rec.calls.find((c) => c.op === 'moveTo')!
    // Ship is centred in an 800x600 viewport at zoom 1.
    expect(start.args).toEqual([400, 300])
    expect(rec.calls.find((c) => c.op === 'lineTo')!.args).toEqual([460, 300])
  })

  it('warms the stroke toward the heat cap as the drawn length grows', () => {
    const long: Vec2[] = [
      { x: 0, y: 0 },
      { x: 0.9 / PATH.baseHeatPerUnit, y: 0 },
    ]
    drawPathPreview(rec.ctx, ship(), camera(), long)
    expect(rec.style.strokeStyle).toBe(heatColor(0.9, false))
  })

  it('greys out while the drive is still on cooldown', () => {
    const cooling = { ...ship(), orderCooldownRemaining: 0.2 }
    drawPathPreview(rec.ctx, cooling, camera(), [
      { x: 0, y: 0 },
      { x: 60, y: 0 },
    ])
    expect(rec.style.strokeStyle).toBe('#667788')
  })
})
