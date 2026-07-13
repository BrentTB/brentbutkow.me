import { useEffect, useRef, useState } from 'react'
import { OLD_INTERPRETER_DEATH_DEPTH } from '../../data'
import { DepthSeries } from '../../depth-series'
import styles from './StackDepthGraph.module.scss'

interface StackDepthGraphProps {
  series: DepthSeries
  /** Total samples pushed — the redraw trigger (the series itself is a stable mutable ref). */
  sampleCount: number
  depth: number
  peakDepth: number
  instructionCount: number
  isFunMode: boolean
}

interface GraphColors {
  accent: string
  accentDim: string
  danger: string
  muted: string
  border: string
}

const formatCount = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 10_000) return `${(n / 1_000).toFixed(0)}k`
  return n.toLocaleString('en-US')
}

export function StackDepthGraph({
  series,
  sampleCount,
  depth,
  peakDepth,
  instructionCount,
  isFunMode,
}: StackDepthGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Palette read from the CSS custom properties once — no per-frame getComputedStyle.
  const colorsRef = useRef<GraphColors | null>(null)
  // Bumped when the container resizes, so the chart redraws at the new width (orientation
  // changes, and layouts where the first effect ran before the canvas had a size).
  const [resizeTick, setResizeTick] = useState(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return
    const observer = new ResizeObserver(() => setResizeTick((t) => t + 1))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return
    if (colorsRef.current === null) {
      const style = getComputedStyle(canvas)
      const accentRgb = style.getPropertyValue('--accent-rgb').trim() || '233, 184, 114'
      colorsRef.current = {
        accent: style.getPropertyValue('--accent').trim() || '#e9b872',
        accentDim: `rgba(${accentRgb}, 0.28)`,
        danger: style.getPropertyValue('--danger').trim() || '#e57373',
        muted: style.getPropertyValue('--muted').trim() || '#8d8a82',
        border: style.getPropertyValue('--border').trim() || 'rgba(255,255,255,0.09)',
      }
    }
    const colors = colorsRef.current

    const dpr = window.devicePixelRatio || 1
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width === 0 || height === 0) return
    if (canvas.width !== Math.round(width * dpr)) canvas.width = Math.round(width * dpr)
    if (canvas.height !== Math.round(height * dpr)) canvas.height = Math.round(height * dpr)

    const ctx = canvas.getContext('2d')
    if (ctx === null) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    const padTop = 14
    const padBottom = 18
    const plotH = height - padTop - padBottom
    // The red line stays in frame: scale to whichever is taller, run or ceiling.
    const yMax = Math.max(peakDepth * 1.1, OLD_INTERPRETER_DEATH_DEPTH * 1.25, 10)
    const yOf = (v: number) => padTop + plotH - (v / yMax) * plotH

    // Depth envelope: filled max-area plus a min/max band per bucket.
    const buckets = series.buckets()
    if (buckets.length > 0) {
      const step = width / buckets.length
      ctx.beginPath()
      ctx.moveTo(0, yOf(0))
      for (let i = 0; i < buckets.length; i++) {
        ctx.lineTo(i * step, yOf(buckets[i].max))
        ctx.lineTo((i + 1) * step, yOf(buckets[i].max))
      }
      ctx.lineTo(buckets.length * step, yOf(0))
      ctx.closePath()
      ctx.fillStyle = colors.accentDim
      ctx.fill()
      ctx.beginPath()
      for (let i = 0; i < buckets.length; i++) {
        const x = i * step
        if (i === 0) ctx.moveTo(x, yOf(buckets[i].max))
        ctx.lineTo(x, yOf(buckets[i].max))
        ctx.lineTo(x + step, yOf(buckets[i].max))
      }
      ctx.strokeStyle = colors.accent
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    // The hairline the whole page exists for.
    const deathY = yOf(OLD_INTERPRETER_DEATH_DEPTH)
    ctx.strokeStyle = colors.danger
    ctx.lineWidth = 1
    ctx.setLineDash([5, 4])
    ctx.beginPath()
    ctx.moveTo(0, deathY)
    ctx.lineTo(width, deathY)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = colors.danger
    ctx.font = '10px IBM Plex Mono, monospace'
    ctx.textBaseline = 'bottom'
    ctx.fillText(
      `${OLD_INTERPRETER_DEATH_DEPTH} — the old C++ interpreter died here`,
      6,
      deathY - 3
    )
    if (isFunMode) {
      ctx.textBaseline = 'middle'
      ctx.fillText('🪦', width - 22, deathY)
    }

    // Axis baseline + y-scale label.
    ctx.strokeStyle = colors.border
    ctx.beginPath()
    ctx.moveTo(0, yOf(0) + 0.5)
    ctx.lineTo(width, yOf(0) + 0.5)
    ctx.stroke()
    ctx.fillStyle = colors.muted
    ctx.textBaseline = 'top'
    ctx.fillText(formatCount(Math.round(yMax)), 6, padTop - 12 < 0 ? 2 : padTop - 12)
  }, [series, sampleCount, depth, peakDepth, isFunMode, resizeTick])

  return (
    <figure className={styles.graph}>
      <figcaption className={styles.caption}>
        <span className={styles.label}>stack depth</span>
        <span className={styles.readout}>
          depth {depth.toLocaleString('en-US')} · peak {peakDepth.toLocaleString('en-US')} ·{' '}
          {formatCount(instructionCount)} instructions
        </span>
      </figcaption>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label={`Stack depth over time. Current depth ${depth.toLocaleString('en-US')}, peak ${peakDepth.toLocaleString('en-US')}, red line marks ${OLD_INTERPRETER_DEATH_DEPTH} where the original interpreter crashed.`}
      />
    </figure>
  )
}
