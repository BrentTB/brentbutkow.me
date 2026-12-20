import { Tile } from '../maze-dungeon.types'
import { DungeonGrid } from '../engine/dungeon/grid'
import { GridPalette, RouteFrame, drawCursor, drawRoute, floodShade } from './overlay'

/** Faint grid lines between floor cells first, then the solid outline where floor meets rock over them. */
const EDGE_PASSES = [true, false] as const

/**
 * Draws one dungeon frame like a tabletop map: dark rock, lighter floor ruled with a faint grid, and a solid
 * line wherever floor meets rock. Nothing here allocates.
 */
export function drawDungeon(
  ctx: CanvasRenderingContext2D,
  frame: RouteFrame<DungeonGrid>,
  palette: GridPalette
) {
  const { grid, solution } = frame
  const { width, height, tiles } = grid
  const canvasWidth = ctx.canvas.width
  const canvasHeight = ctx.canvas.height
  const cell = Math.min(canvasWidth / width, canvasHeight / height)
  const left = (canvasWidth - cell * width) / 2
  const top = (canvasHeight - cell * height) / 2
  const cellCount = width * height

  ctx.clearRect(0, 0, canvasWidth, canvasHeight)
  ctx.fillStyle = palette.untouched
  ctx.fillRect(left, top, cell * width, cell * height)

  for (let index = 0; index < cellCount; index++) {
    const tile = tiles[index]
    if (tile === Tile.rock) continue
    const x = left + (index % width) * cell
    const y = top + Math.floor(index / width) * cell
    ctx.fillStyle = palette.carved
    ctx.fillRect(x, y, cell + 0.5, cell + 0.5)
    if (tile === Tile.corridor) {
      ctx.fillStyle = palette.corridor
      ctx.fillRect(x, y, cell + 0.5, cell + 0.5)
    }
    const distance = solution.distance[index]
    if (distance >= 0) {
      ctx.fillStyle = palette.flood[floodShade(distance, solution.reach)]
      ctx.fillRect(x, y, cell + 0.5, cell + 0.5)
    }
  }

  drawCursor(ctx, grid.cursor, width, palette, left, top, cell)

  // Each cell draws its east and south edge: faint between two open cells, solid between open and rock.
  ctx.lineCap = 'square'
  for (const faint of EDGE_PASSES) {
    ctx.beginPath()
    for (let index = 0; index < cellCount; index++) {
      const column = index % width
      const row = Math.floor(index / width)
      const open = tiles[index] !== Tile.rock
      const x = left + column * cell
      const y = top + row * cell

      if (column + 1 < width) {
        const eastOpen = tiles[index + 1] !== Tile.rock
        if (faint ? open && eastOpen : open !== eastOpen) {
          ctx.moveTo(x + cell, y)
          ctx.lineTo(x + cell, y + cell)
        }
      }
      if (row + 1 < height) {
        const southOpen = tiles[index + width] !== Tile.rock
        if (faint ? open && southOpen : open !== southOpen) {
          ctx.moveTo(x, y + cell)
          ctx.lineTo(x + cell, y + cell)
        }
      }
    }
    ctx.lineWidth = faint ? 1 : Math.max(1, cell * 0.14)
    ctx.strokeStyle = faint ? palette.faintWall : palette.wall
    ctx.stroke()
  }

  drawRoute(ctx, frame, palette, left, top, cell)
}
