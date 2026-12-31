import { everyFrame } from '../utils/every-frame'
import { onPanel } from './overlay-canvas'
import { addGrain, createGrid, EMPTY, rebuildGrid, shadeOf, SOLID, stepSand } from './sand-grid'
import { readWordBoxes } from './word-boxes'

const CELL = 3
/** Red, green and blue of each shade of sand. */
const SHADES = [
  [233, 184, 114],
  [217, 166, 94],
  [243, 201, 140],
  [200, 147, 77],
]
const GRAINS_PER_STEP = 5
const POUR_RADIUS = 5
const STEP_SECONDS = 1 / 150
const MAX_STEPS = 5
const REREAD_MS = 300

/** Hold the mouse down to pour sand on the page. It stays where it lands when the page scrolls. */
function pourSand(fluid: boolean): () => void {
  const root = document.getElementById('root')!
  // One pixel for each grain, over the whole page, so the browser scrolls it with the words.
  const canvas = document.createElement('canvas')
  canvas.style.cssText =
    'position:absolute;top:0;left:0;z-index:5;max-width:none;pointer-events:none;image-rendering:pixelated'
  canvas.setAttribute('aria-hidden', 'true')
  // Beside the navbar, so the sand scrolls away under it.
  const shell = root.querySelector('nav')?.closest('[class*="shell"]') ?? document.body
  shell.append(canvas)
  const ctx = canvas.getContext('2d')!
  let grid = createGrid(0, 0)
  let mouse: { x: number; y: number } | null = null
  let owed = 0

  const readPage = () => {
    const columns = Math.floor(document.documentElement.clientWidth / CELL)
    const rows = Math.floor(root.getBoundingClientRect().height / CELL)
    if (canvas.width !== columns || canvas.height !== rows) {
      canvas.width = columns
      canvas.height = rows
      canvas.style.width = `${columns * CELL}px`
      canvas.style.height = `${rows * CELL}px`
    }
    canvas.style.left = `${shell === document.body ? 0 : -shell.getBoundingClientRect().left}px`
    const solid = readWordBoxes(root).map(({ left, top, right, bottom }) => ({
      left: left / CELL,
      top: top / CELL,
      right: right / CELL,
      bottom: bottom / CELL,
    }))
    grid = rebuildGrid(grid, columns, rows, solid)
  }

  const pour = () => {
    if (!mouse) return
    const x = (mouse.x + window.scrollX) / CELL
    const y = (mouse.y + window.scrollY) / CELL
    for (let i = 0; i < GRAINS_PER_STEP; i++) {
      addGrain(
        grid,
        Math.floor(x + (Math.random() - 0.5) * 2 * POUR_RADIUS),
        Math.floor(y + (Math.random() - 0.5) * POUR_RADIUS),
        Math.random
      )
    }
  }

  const draw = () => {
    const { columns, rows, cells, dirty } = grid
    for (let y = 0; y < rows; y++) {
      if (!dirty[y]) continue
      const from = y
      while (y < rows && dirty[y]) dirty[y++] = 0
      const image = ctx.createImageData(columns, y - from)
      for (let i = 0; i < image.data.length / 4; i++) {
        const cell = cells[from * columns + i]
        if (cell === EMPTY || cell === SOLID) continue
        const [red, green, blue] = SHADES[shadeOf(cell) - 1]
        image.data.set([red, green, blue, 255], i * 4)
      }
      ctx.putImageData(image, 0, from)
    }
  }

  readPage()
  const stop = everyFrame((dt) => {
    owed = Math.min(MAX_STEPS, owed + dt / STEP_SECONDS)
    for (; owed >= 1; owed--) {
      pour()
      stepSand(grid, fluid, Math.random)
    }
    if (grid.columns > 0) draw()
  })

  let timer = 0
  const pageChanged = () => {
    clearTimeout(timer)
    timer = window.setTimeout(readPage, REREAD_MS)
  }
  const mutations = new MutationObserver(pageChanged)
  mutations.observe(root, { childList: true, subtree: true, characterData: true })
  const sizes = new ResizeObserver(pageChanged)
  sizes.observe(root)

  const onDown = (event: PointerEvent) => {
    if (onPanel(event)) return
    event.preventDefault()
    mouse = { x: event.clientX, y: event.clientY }
  }
  const onMove = (event: PointerEvent) => {
    if (mouse) mouse = { x: event.clientX, y: event.clientY }
  }
  const onUp = () => (mouse = null)
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  document.body.style.userSelect = 'none'
  return () => {
    stop()
    clearTimeout(timer)
    mutations.disconnect()
    sizes.disconnect()
    canvas.remove()
    document.body.style.userSelect = ''
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
}

export const startDrySand = () => pourSand(false)
export const startFluidSand = () => pourSand(true)
