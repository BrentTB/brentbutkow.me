import { RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { everyFrame } from '../utils/every-frame'
import { applyMoves, Move, moveForKey, stepOnce } from './controls'
import { Door, Player, START } from './data'
import { drawView, FONT, LINE_PX } from './draw-view'
import { createView, doorAhead, look } from './raycast'

type MazeOptions = {
  canvasRef: RefObject<HTMLCanvasElement>
  /** The arrow on the map. */
  markerRef: RefObject<SVGGElement>
  /** Reduced motion: every press is one jump. */
  still: boolean
  onEnter: (door: Door) => void
}

const isButton = (target: EventTarget | null) =>
  target instanceof Element && target.closest('button') !== null

/** Walks the player round the maze and draws what they see. Returns the door in front of them. */
export function useMaze({ canvasRef, markerRef, still, onEnter }: MazeOptions) {
  const player = useRef<Player>(START)
  const held = useRef(new Set<Move>())
  const redraw = useRef(() => {})
  const [ahead, setAhead] = useState<Door | null>(null)
  const onEnterRef = useRef(onEnter)
  onEnterRef.current = onEnter

  const moveTo = useCallback((next: Player) => {
    if (next === player.current) return
    player.current = next
    setAhead(doorAhead(next))
    redraw.current()
  }, [])

  const step = useCallback((move: Move) => moveTo(stepOnce(player.current, move)), [moveTo])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let view = createView(0, 0)
    let charWidth = 1

    const draw = () => {
      const { x, y, angle } = player.current
      look(player.current, view, charWidth / LINE_PX)
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
      drawView(ctx, view, charWidth)
      const degrees = (angle * 180) / Math.PI
      markerRef.current?.setAttribute('transform', `translate(${x} ${y}) rotate(${degrees})`)
    }
    redraw.current = draw

    const fit = () => {
      const scale = window.devicePixelRatio || 1
      const { clientWidth, clientHeight } = canvas
      canvas.width = Math.round(clientWidth * scale)
      canvas.height = Math.round(clientHeight * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.font = FONT
      ctx.textBaseline = 'top'
      charWidth = ctx.measureText('M').width || 1
      view = createView(Math.ceil(clientWidth / charWidth), Math.ceil(clientHeight / LINE_PX))
      draw()
    }
    fit()
    const sizes = new ResizeObserver(fit)
    sizes.observe(canvas)
    return () => {
      sizes.disconnect()
      redraw.current = () => {}
    }
  }, [canvasRef, markerRef])

  useEffect(() => {
    if (still) return
    const pressed = held.current
    const stop = everyFrame((dt) => moveTo(applyMoves(player.current, pressed, dt)))
    return () => {
      stop()
      pressed.clear()
    }
  }, [still, moveTo])

  useEffect(() => {
    const pressed = held.current
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const move = moveForKey(event.key)
      if (move) {
        event.preventDefault()
        if (still) step(move)
        else pressed.add(move)
        return
      }
      if ((event.key !== 'Enter' && event.key !== ' ') || isButton(event.target)) return
      event.preventDefault()
      const door = doorAhead(player.current)
      if (door && !event.repeat) onEnterRef.current(door)
    }
    const onKeyUp = (event: KeyboardEvent) => {
      const move = moveForKey(event.key)
      if (move) pressed.delete(move)
    }
    // No key or finger is seen lifting once the window has lost focus.
    const letGo = () => pressed.clear()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', letGo)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', letGo)
    }
  }, [still, step])

  const press = useCallback(
    (move: Move) => {
      if (still) step(move)
      else held.current.add(move)
    },
    [still, step]
  )
  const release = useCallback((move: Move) => held.current.delete(move), [])

  return { ahead, press, release, step }
}
