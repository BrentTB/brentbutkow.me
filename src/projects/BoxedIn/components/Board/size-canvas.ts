/**
 * Matches a canvas's pixels to its size on the page and the screen's density, and returns a context that
 * draws in CSS pixels. Null while it has no size, or where canvas is not supported.
 */
export function sizeCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const { clientWidth, clientHeight } = canvas
  if (clientWidth === 0 || clientHeight === 0) return null
  const ctx = canvas.getContext('2d')
  if (ctx === null) return null
  const density = window.devicePixelRatio || 1
  const width = Math.round(clientWidth * density)
  const height = Math.round(clientHeight * density)
  // Setting either one clears the canvas, so only when it changes.
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  ctx.setTransform(density, 0, 0, density, 0, 0)
  return ctx
}
