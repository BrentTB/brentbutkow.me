// Draws one favicon frame onto a canvas: gold monospace characters on a dark rounded tile, plus the
// RGB-split glitch. No runtime imports, so scripts/generate-favicons.mjs can run this same file in
// headless Chrome and the static icon files match the animated frames exactly.

import type { Frame } from './favicon-timeline'

const GOLD = '#e9b872'
const DIM_GOLD = '#8a6f45'
/** The `~` of a path: softer than the letters, but bright enough to read at 16px. */
const TILDE_GOLD = '#ba945c'
const TILE = '#16130f'
const TILE_EDGE = '#3a3128'
const SPLIT_COLORS = ['#3cc8e1', '#e13c78']
const FONT_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const GLITCH_GLYPHS = 'b6ßЬ#%&@$?ЖΣ0▓<>/{}'
/** Characters drawn in the dimmer gold: the eyes of a face. */
const DIM_CHARS = ':'

const SLOTS = 3
/** Monospace advance width as a fraction of the font size. */
const CHAR_WIDTH = 0.6
/** Every distance below is in this unit grid, scaled to the canvas size. */
const UNITS = 128

type Layers = { ink: CanvasRenderingContext2D; tint: CanvasRenderingContext2D }
const layersBySize = new Map<number, Layers>()

function layersFor(size: number): Layers {
  let layers = layersBySize.get(size)
  if (!layers) {
    const make = () => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('favicon: 2D canvas unavailable')
      return ctx
    }
    layers = { ink: make(), tint: make() }
    layersBySize.set(size, layers)
  }
  return layers
}

/** A stable pseudo-random number in [0, 1) for a seed, so a glitch frame always looks the same. */
function hash(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function drawTile(ctx: CanvasRenderingContext2D, size: number, fullBleed: boolean) {
  ctx.fillStyle = TILE
  if (fullBleed) {
    ctx.fillRect(0, 0, size, size)
    return
  }
  const inset = (2 / UNITS) * size
  ctx.beginPath()
  ctx.roundRect(inset, inset, size - inset * 2, size - inset * 2, size * 0.2)
  ctx.fill()
  ctx.strokeStyle = TILE_EDGE
  ctx.lineWidth = inset
  ctx.stroke()
}

function drawRow(ctx: CanvasRenderingContext2D, frame: Frame, size: number) {
  const px = (size * 0.86) / (SLOTS * CHAR_WIDTH)
  const x0 = (size - SLOTS * px * CHAR_WIDTH) / 2
  const y = size * 0.52
  const { text, glitch, yoffs } = frame
  ctx.font = `700 ${px}px ${FONT_STACK}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    let drawn = ch
    if (glitch && ch !== ' ') {
      // Characters settle left to right as the glitch resolves.
      const settlesAt = 0.45 + 0.35 * (text.length > 1 ? i / (text.length - 1) : 1)
      if (glitch.t < settlesAt) {
        drawn = GLITCH_GLYPHS[Math.floor(hash(glitch.seed * 7 + i * 13) * GLITCH_GLYPHS.length)]
      }
    }
    ctx.fillStyle = ch === '~' ? TILDE_GOLD : DIM_CHARS.includes(ch) ? DIM_GOLD : GOLD
    ctx.fillText(drawn, x0 + i * px * CHAR_WIDTH, y + (yoffs?.[i] ?? 0) * px)
  }
  if (frame.cursor) {
    ctx.fillStyle = GOLD
    const x = x0 + text.length * px * CHAR_WIDTH + px * 0.04
    ctx.fillRect(x, y + px * 0.3, px * 0.52, px * 0.12)
  }
}

/** A pill switch: a dim track with a gold knob while off, a gold track with a dark knob once on. */
function drawToggle(ctx: CanvasRenderingContext2D, knob: number, size: number) {
  const width = size * 0.78
  const height = size * 0.42
  const x = (size - width) / 2
  const y = (size - height) / 2
  const on = knob > 0.5
  ctx.fillStyle = on ? GOLD : TILE_EDGE
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, height / 2)
  ctx.fill()
  const radius = height * 0.36
  const travel = width - height
  ctx.fillStyle = on ? TILE : DIM_GOLD
  ctx.beginPath()
  ctx.arc(x + height / 2 + travel * knob, size / 2, radius, 0, Math.PI * 2)
  ctx.fill()
}

/** Text with line breaks: a 3×3 grid of smaller characters. */
function drawGrid(ctx: CanvasRenderingContext2D, text: string, size: number) {
  ctx.font = `700 ${size * 0.34}px ${FONT_STACK}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillStyle = GOLD
  let row = 0
  let col = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '\n') {
      row++
      col = 0
      continue
    }
    if (ch !== ' ') ctx.fillText(ch, size * (0.26 + col * 0.24), size * (0.27 + row * 0.24))
    col++
  }
}

/**
 * Draws `frame` filling `ctx`'s square canvas. `fullBleed` fills the whole square with no rounded
 * corners, for home-screen icons that the platform masks itself.
 */
export function drawFavicon(ctx: CanvasRenderingContext2D, frame: Frame, fullBleed = false) {
  const size = ctx.canvas.width
  const unit = size / UNITS
  const { ink, tint } = layersFor(size)

  ctx.clearRect(0, 0, size, size)
  drawTile(ctx, size, fullBleed)

  ink.clearRect(0, 0, size, size)
  if (frame.toggle) drawToggle(ink, frame.toggle.knob, size)
  else if (frame.text.includes('\n')) drawGrid(ink, frame.text, size)
  else drawRow(ink, frame, size)

  const { glitch } = frame
  if (glitch) {
    const split = (6 * glitch.amp + 1) * unit
    for (let i = 0; i < SPLIT_COLORS.length; i++) {
      tint.globalCompositeOperation = 'source-over'
      tint.clearRect(0, 0, size, size)
      tint.drawImage(ink.canvas, 0, 0)
      tint.globalCompositeOperation = 'source-in'
      tint.fillStyle = SPLIT_COLORS[i]
      tint.fillRect(0, 0, size, size)
      ctx.globalAlpha = 0.7
      ctx.drawImage(tint.canvas, i === 0 ? -split : split, 0)
      ctx.globalAlpha = 1
    }
  }
  ctx.drawImage(ink.canvas, 0, 0)

  if (glitch) {
    const slices = Math.floor(3 * glitch.amp) + 1
    for (let i = 0; i < slices; i++) {
      const y = hash(glitch.seed * 3 + i) * size * 0.8 + size * 0.1
      const height = (4 + hash(glitch.seed + i * 9) * 12) * unit
      const shift = (hash(glitch.seed * 5 + i) - 0.5) * 26 * glitch.amp * unit
      ctx.drawImage(ctx.canvas, 0, y, size, height, shift, y, size, height)
    }
  }
}
