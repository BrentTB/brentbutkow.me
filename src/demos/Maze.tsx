import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Door, look, map, start, walk } from './raycast'
import { everyFrame } from './overlay-canvas'
import styles from './demos.module.scss'

const WALK = 2.6
const TURN = 2.4
const FONT_PX = 13
const LINE_PX = 14

const controls: Record<string, string> = {
  ArrowUp: 'forward',
  w: 'forward',
  ArrowDown: 'back',
  s: 'back',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  a: 'strafeLeft',
  d: 'strafeRight',
}

export function Maze({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const held = useRef(new Set<string>())
  const aheadRef = useRef<Door | null>(null)
  const [ahead, setAhead] = useState<Door | null>(null)
  const navigate = useNavigate()

  const enter = () => {
    if (!aheadRef.current) return
    navigate(aheadRef.current.path)
    onClose()
  }
  const enterRef = useRef(enter)
  enterRef.current = enter

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const pressed = held.current
    let player = start
    const stop = everyFrame((dt) => {
      const on = (name: string) => (pressed.has(name) ? 1 : 0)
      player = walk(
        player,
        (on('forward') - on('back')) * WALK * dt,
        (on('strafeRight') - on('strafeLeft')) * WALK * dt,
        (on('right') - on('left')) * TURN * dt
      )
      const scale = window.devicePixelRatio || 1
      const { clientWidth: width, clientHeight: height } = canvas
      if (canvas.width !== width * scale || canvas.height !== height * scale) {
        canvas.width = width * scale
        canvas.height = height * scale
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.font = `${FONT_PX}px "IBM Plex Mono", monospace`
      ctx.textBaseline = 'top'
      const charWidth = ctx.measureText('M').width
      const columns = Math.floor(width / charWidth)
      const rows = Math.floor(height / LINE_PX)
      const { text, doorMask, ahead: door } = look(player, columns, rows, charWidth / LINE_PX)
      ctx.fillStyle = '#050608'
      ctx.fillRect(0, 0, width, height)
      text.forEach((line, row) => {
        ctx.fillStyle = row > rows / 2 ? '#8b877c' : '#a3a097'
        ctx.fillText(
          [...line].map((character, column) => (doorMask[row][column] ? ' ' : character)).join(''),
          0,
          row * LINE_PX
        )
        ctx.fillStyle = '#e9b872'
        ctx.fillText(
          [...line].map((character, column) => (doorMask[row][column] ? character : ' ')).join(''),
          0,
          row * LINE_PX
        )
      })
      // A small map in the corner.
      const cell = 6
      map.forEach((line, y) =>
        [...line].forEach((square, x) => {
          if (square === '.') return
          ctx.fillStyle = square === '#' ? 'rgba(163,160,151,0.5)' : '#e9b872'
          ctx.fillRect(12 + x * cell, 12 + y * cell, cell - 1, cell - 1)
        })
      )
      ctx.fillStyle = '#f3efe7'
      ctx.beginPath()
      ctx.arc(12 + player.x * cell, 12 + player.y * cell, 3, 0, Math.PI * 2)
      ctx.fill()
      if (door !== aheadRef.current) {
        aheadRef.current = door
        setAhead(door)
      }
    })
    const nameOf = (key: string) => controls[key.length === 1 ? key.toLowerCase() : key]
    const onDown = (event: KeyboardEvent) => {
      const name = nameOf(event.key)
      if (name) pressed.add(name)
      else if (event.key === 'Enter' || event.key === ' ') enterRef.current()
      else return
      event.preventDefault()
    }
    const onUp = (event: KeyboardEvent) => pressed.delete(nameOf(event.key))
    const letGo = () => pressed.clear()
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', letGo)
    return () => {
      stop()
      letGo()
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', letGo)
    }
  }, [])

  const hold = (name: string) => ({
    onPointerDown: () => held.current.add(name),
    onPointerUp: () => held.current.delete(name),
    onPointerLeave: () => held.current.delete(name),
  })

  return (
    <div className={styles.maze}>
      <canvas ref={canvasRef} />
      <p className={styles.door}>
        {ahead ? (
          <button type="button" onClick={enter}>
            Open {ahead.label} (Enter)
          </button>
        ) : (
          'Arrows or WASD to walk. The gold doors are pages.'
        )}
      </p>
      <div className={styles.pad}>
        <button type="button" aria-label="Turn left" {...hold('left')}>
          ←
        </button>
        <button type="button" aria-label="Forward" {...hold('forward')}>
          ↑
        </button>
        <button type="button" aria-label="Back" {...hold('back')}>
          ↓
        </button>
        <button type="button" aria-label="Turn right" {...hold('right')}>
          →
        </button>
      </div>
    </div>
  )
}
