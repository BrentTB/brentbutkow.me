import { findDebris } from '../cheats/effects/debris/find-debris'
import { everyFrame, onPanel, overlayCanvas } from './overlay-canvas'

const CELL = 4
const EMPTY = 0
const SOLID = 255
const SHADES = ['#e9b872', '#d9a65e', '#f3c98c', '#c8934d']
const POUR = 14
const POUR_RADIUS = 5
const STEPS_PER_FRAME = 2

/** Hold the mouse down to pour sand, which piles up on the words. */
export function startSand(): () => void {
  const { ctx, remove } = overlayCanvas()
  let columns = 0
  let rows = 0
  let grid = new Uint8Array(0)
  let mouse: { x: number; y: number } | null = null

  const readPage = () => {
    const nextColumns = Math.ceil(window.innerWidth / CELL)
    const nextRows = Math.ceil(window.innerHeight / CELL)
    const next = new Uint8Array(nextColumns * nextRows)
    for (let y = 0; y < Math.min(rows, nextRows); y++) {
      for (let x = 0; x < Math.min(columns, nextColumns); x++) {
        const cell = grid[y * columns + x]
        if (cell !== SOLID) next[y * nextColumns + x] = cell
      }
    }
    for (const { left, top, width, height } of findDebris(document.getElementById('root')!)) {
      // Letters stand well inside their line's box.
      const inset = height * 0.24
      const from = Math.max(0, Math.floor((top + inset) / CELL))
      const to = Math.min(nextRows - 1, Math.floor((top + height - inset) / CELL))
      for (let y = from; y <= to; y++) {
        const start = Math.max(0, Math.floor(left / CELL))
        const end = Math.min(nextColumns - 1, Math.floor((left + width) / CELL))
        next.fill(SOLID, y * nextColumns + start, y * nextColumns + end + 1)
      }
    }
    columns = nextColumns
    rows = nextRows
    grid = next
  }

  const step = () => {
    const leftFirst = Math.random() < 0.5
    for (let y = rows - 2; y >= 0; y--) {
      for (let i = 0; i < columns; i++) {
        const x = leftFirst ? i : columns - 1 - i
        const at = y * columns + x
        const grain = grid[at]
        if (grain === EMPTY || grain === SOLID) continue
        const below = at + columns
        const side = Math.random() < 0.5 ? -1 : 1
        let to = -1
        if (grid[below] === EMPTY) to = below
        else if (x + side >= 0 && x + side < columns && grid[below + side] === EMPTY)
          to = below + side
        else if (x - side >= 0 && x - side < columns && grid[below - side] === EMPTY)
          to = below - side
        if (to < 0) continue
        grid[to] = grain
        grid[at] = EMPTY
      }
    }
  }

  const pour = () => {
    if (!mouse) return
    for (let i = 0; i < POUR; i++) {
      const x = Math.floor(mouse.x / CELL + (Math.random() - 0.5) * 2 * POUR_RADIUS)
      const y = Math.floor(mouse.y / CELL + (Math.random() - 0.5) * POUR_RADIUS)
      if (x < 0 || x >= columns || y < 0 || y >= rows) continue
      const at = y * columns + x
      if (grid[at] === EMPTY) grid[at] = 1 + Math.floor(Math.random() * SHADES.length)
    }
  }

  readPage()
  const stop = everyFrame(() => {
    pour()
    for (let i = 0; i < STEPS_PER_FRAME; i++) step()
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    SHADES.forEach((shade, index) => {
      ctx.fillStyle = shade
      for (let at = 0; at < grid.length; at++) {
        if (grid[at] === index + 1) {
          ctx.fillRect((at % columns) * CELL, Math.floor(at / columns) * CELL, CELL, CELL)
        }
      }
    })
  })

  const onDown = (event: PointerEvent) => {
    if (onPanel(event)) return
    event.preventDefault()
    mouse = { x: event.clientX, y: event.clientY }
  }
  const onMove = (event: PointerEvent) => {
    if (mouse) mouse = { x: event.clientX, y: event.clientY }
  }
  const onUp = () => (mouse = null)
  // The page scrolls away under the sand, so what was resting on it falls.
  window.addEventListener('scroll', readPage, { passive: true })
  window.addEventListener('resize', readPage)
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  document.body.style.userSelect = 'none'
  return () => {
    stop()
    remove()
    document.body.style.userSelect = ''
    window.removeEventListener('scroll', readPage)
    window.removeEventListener('resize', readPage)
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
}
