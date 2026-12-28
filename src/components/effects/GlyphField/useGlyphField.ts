import { RefObject, useEffect } from 'react'
import { GRID, SCROLL_FOLLOW, TEXT_SHIELD } from './engine/config'
import {
  clickBlob,
  createField,
  rowAt,
  scrollField,
  stepField,
  warmTrail,
  type Field,
} from './engine/field'
import { createFieldPainter, type FieldPainter } from './engine/render'
import { shieldText, type ShieldBox } from './engine/text-shield'
import { readShieldBoxes } from './read-shield-boxes'

// Caps per-frame time so a backgrounded tab (rAF paused, clock running) resumes without a lurch.
const MAX_FRAME_STEP = 0.05
const NO_POINTER = Number.NaN

/**
 * Runs the Fun-mode glyph field on two stacked canvases: `baseRef` holds the glyphs, `haloRef` the
 * gold glow around the cursor. Blobs of light ooze across the grid, the cursor leaves a gold trail,
 * and a click drops a blob. Both dim behind page text, which it re-reads after DOM changes.
 *
 * The canvases are part of the page, so the browser scrolls them with the text even when this code runs
 * late, as it does during a phone's fling. They reach a few spare rows past the viewport, and hop by
 * whole rows as the page scrolls; the field and painter shift by the same rows, so nothing appears to move.
 * With `still` set (reduced motion) it paints a resting frame per resize or scroll and nothing
 * animates. No-ops when a canvas or a 2D context is missing; on unmount it stops the loop and removes
 * its listeners.
 */
export function useGlyphField(
  baseRef: RefObject<HTMLCanvasElement | null>,
  haloRef: RefObject<HTMLCanvasElement | null>,
  still: boolean
) {
  useEffect(() => {
    const baseCanvas = baseRef.current
    const haloCanvas = haloRef.current
    if (!baseCanvas || !haloCanvas) return
    const base = baseCanvas.getContext('2d')
    const halo = haloCanvas.getContext('2d')
    if (!base || !halo) return

    const root = document.documentElement

    let width = 0
    let height = 0
    let field: Field = createField(1, 1, Math.random)
    let painter: FieldPainter = createFieldPainter(base, halo, 1, 0, 0, 1)
    let dpr = 1

    let placedAt = Number.NaN
    const followScroll = () => {
      const topRow = rowAt(window.scrollY) - SCROLL_FOLLOW.spareRows
      // NaN before the first placement, which never compares as near.
      if (Math.abs(topRow - placedAt) < SCROLL_FOLLOW.hopRows) return
      placedAt = topRow
      scrollField(field, topRow)
      // Snapped to whole device px, so a zoomed page never resamples the glyphs.
      const top = Math.round(topRow * GRID.cellHeight * dpr) / dpr
      const transform = `translate3d(0, ${top}px, 0)`
      baseCanvas.style.transform = transform
      haloCanvas.style.transform = transform
    }

    let boxes: ShieldBox[] = []
    let shieldedAt = { x: Number.NaN, y: Number.NaN, boxes }
    const shield = () => {
      const { scrollX, scrollY } = window
      if (shieldedAt.x === scrollX && shieldedAt.y === scrollY && shieldedAt.boxes === boxes) return
      shieldText(field, boxes, scrollX, scrollY)
      shieldedAt = { x: scrollX, y: scrollY, boxes }
    }
    const rereadText = () => {
      boxes = readShieldBoxes()
    }

    const paintNow = () => {
      followScroll()
      shield()
      painter.paint(field)
    }
    const paintStill = () => {
      if (still) paintNow()
    }

    // Skipped while the canvas keeps its size: a phone fires `resize` whenever its toolbar slides, and a
    // rebuilt field would swap every glyph and drop the blobs.
    const resize = () => {
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2)
      const { clientWidth, clientHeight } = baseCanvas
      if (clientWidth === width && clientHeight === height && nextDpr === dpr) return
      dpr = nextDpr
      width = clientWidth
      height = clientHeight
      for (const [canvas, ctx] of [
        [baseCanvas, base],
        [haloCanvas, halo],
      ] as const) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      field = createField(width, height, Math.random)
      painter = createFieldPainter(base, halo, field.glyphs.length, width, height, dpr)
      placedAt = Number.NaN
      rereadText()
      shieldedAt = { x: Number.NaN, y: Number.NaN, boxes }
      paintNow()
    }

    // The mono web font can land after the first paint; repaint every glyph in it once it does.
    let disposed = false
    void document.fonts?.ready.then(() => {
      if (disposed) return
      rereadText()
      painter.invalidate()
      paintStill()
    })

    let rereadTimer = 0
    const textChanged = new MutationObserver(() => {
      window.clearTimeout(rereadTimer)
      rereadTimer = window.setTimeout(() => {
        rereadText()
        paintStill()
      }, TEXT_SHIELD.rereadDelayMs)
    })
    textChanged.observe(document.body, { childList: true, subtree: true, characterData: true })

    for (const canvas of [baseCanvas, haloCanvas]) {
      canvas.style.setProperty('--glyph-spare', `${SCROLL_FOLLOW.spareRows * GRID.cellHeight}px`)
    }
    resize()
    // The canvas can change size with no window resize, and would show its old pixels stretched.
    const sizeChanged = new ResizeObserver(resize)
    sizeChanged.observe(baseCanvas)
    window.addEventListener('resize', resize)
    if (still) window.addEventListener('scroll', paintStill, { passive: true })

    // Pointer in viewport coordinates; the trail's last stamp in page coordinates.
    let pointerX = NO_POINTER
    let pointerY = NO_POINTER
    let trailX = NO_POINTER
    let trailY = NO_POINTER
    const handleMove = (event: PointerEvent) => {
      pointerX = event.clientX
      pointerY = event.clientY
    }
    const handleLeave = () => {
      pointerX = pointerY = trailX = trailY = NO_POINTER
    }
    const handleDown = (event: PointerEvent) => {
      clickBlob(field, event.clientX, event.clientY + window.scrollY)
    }

    let animationId = 0
    let lastMs = 0
    const frame = (nowMs: number) => {
      const dt = lastMs === 0 ? 0 : Math.min((nowMs - lastMs) / 1000, MAX_FRAME_STEP)
      lastMs = nowMs
      followScroll()
      const { scrollY } = window
      if (!Number.isNaN(pointerX)) {
        const pageY = pointerY + scrollY
        const fromX = Number.isNaN(trailX) ? pointerX : trailX
        const fromY = Number.isNaN(trailY) ? pageY : trailY
        warmTrail(field, fromX, fromY, pointerX, pageY)
        trailX = pointerX
        trailY = pageY
      }
      stepField(field, dt, width, window.innerHeight, scrollY)
      shield()
      painter.paint(field)
      animationId = requestAnimationFrame(frame)
    }

    if (!still) {
      window.addEventListener('pointermove', handleMove)
      window.addEventListener('pointerdown', handleDown)
      root.addEventListener('pointerleave', handleLeave)
      animationId = requestAnimationFrame(frame)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(animationId)
      window.clearTimeout(rereadTimer)
      textChanged.disconnect()
      sizeChanged.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', paintStill)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerdown', handleDown)
      root.removeEventListener('pointerleave', handleLeave)
    }
  }, [baseRef, haloRef, still])
}
