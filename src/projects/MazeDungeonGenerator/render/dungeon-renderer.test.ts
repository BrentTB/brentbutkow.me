import { describe, it, expect } from 'vitest'
import { DungeonAlgorithm } from '../maze-dungeon.types'
import { createDungeonRun } from '../engine/dungeon/dungeon-run'
import { drawDungeon } from './dungeon-renderer'
import { fakeContext, testPalette } from './test-canvas'

function makeRun() {
  return createDungeonRun({ width: 40, height: 26, algorithm: DungeonAlgorithm.bsp, seed: 3 })
}

describe('drawDungeon', () => {
  it('draws the floor grid, the rock outline, the path and both markers once dug', () => {
    const run = makeRun()
    run.finish()
    const { context, calls } = fakeContext(400, 260)

    drawDungeon(context, run, testPalette)

    expect(calls.strokes).toEqual(['faint', 'wall', 'path'])
    expect(calls.arc).toBe(2)
  })

  it('draws no markers or path while the dungeon is still being dug', () => {
    const run = makeRun()
    run.advance()
    const { context, calls } = fakeContext(400, 260)

    drawDungeon(context, run, testPalette)

    expect(calls.strokes).toEqual(['faint', 'wall'])
    expect(calls.arc).toBe(0)
  })
})
