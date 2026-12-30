import { findDebris } from '../cheats/effects/debris/find-debris'
import { createShard } from '../cheats/effects/debris/overlay'
import { everyFrame, onPanel } from './overlay-canvas'

const MAX_SPREAD = 46
const OPEN_SECONDS = 1.1

const depthOf = (element: Element, root: Element): number => {
  let depth = 0
  for (let at: Element | null = element; at && at !== root; at = at.parentElement) depth++
  return depth
}

/** The page pulled apart into its layers. Drag to turn it, scroll to spread them. */
export function startExploded(): () => void {
  const root = document.getElementById('root')!
  const stage = document.createElement('div')
  stage.style.cssText =
    'position:fixed;inset:0;z-index:27;background:#0b0c0f;perspective:1600px;overflow:hidden;cursor:grab;touch-action:none'
  const scene = document.createElement('div')
  scene.style.cssText = 'position:absolute;inset:0;transform-style:preserve-3d'
  stage.append(scene)

  const planes: { element: HTMLElement | SVGElement; depth: number }[] = []
  const screen = { width: window.innerWidth, height: window.innerHeight }
  for (const element of root.querySelectorAll('*')) {
    if (element.children.length === 0 || element.closest('svg, button')) continue
    const { left, top, width, height } = element.getBoundingClientRect()
    if (width < 60 || height < 20 || top > screen.height || top + height < 0) continue
    const plane = document.createElement('div')
    const depth = depthOf(element, root)
    plane.style.cssText = `position:absolute;left:${left}px;top:${Math.max(0, top)}px;width:${width}px;height:${Math.min(height + Math.min(0, top), screen.height - Math.max(0, top))}px;border:1px solid rgba(233,184,114,0.35);background:rgba(233,184,114,0.025)`
    const label = document.createElement('span')
    label.textContent = element.tagName.toLowerCase()
    label.style.cssText =
      'position:absolute;left:0;bottom:100%;font:11px "IBM Plex Mono",monospace;color:#a3a097'
    plane.append(label)
    scene.append(plane)
    planes.push({ element: plane, depth })
  }
  for (const piece of findDebris(root)) {
    const shard = createShard(piece)
    shard.style.left = `${piece.left}px`
    shard.style.top = `${piece.top}px`
    scene.append(shard)
    planes.push({ element: shard, depth: depthOf(piece.source, root) + 1 })
  }
  document.body.append(stage)

  const middle = Math.max(...planes.map(({ depth }) => depth)) / 2
  let spread = 1
  let opened = 0
  let turn = { x: -18, y: 32 }
  let drag: { x: number; y: number } | null = null

  const stop = everyFrame((dt) => {
    opened = Math.min(1, opened + dt / OPEN_SECONDS)
    const ease = 1 - (1 - opened) ** 3
    scene.style.transform = `scale(${1 - 0.25 * ease}) rotateX(${turn.x * ease}deg) rotateY(${turn.y * ease}deg)`
    for (const { element, depth } of planes) {
      element.style.transform = `translateZ(${(depth - middle) * MAX_SPREAD * spread * ease}px)`
    }
  })

  const onDown = (event: PointerEvent) => {
    if (!onPanel(event)) drag = { x: event.clientX, y: event.clientY }
  }
  const onMove = (event: PointerEvent) => {
    if (!drag) return
    turn = {
      x: Math.max(-80, Math.min(80, turn.x - (event.clientY - drag.y) * 0.3)),
      y: turn.y + (event.clientX - drag.x) * 0.3,
    }
    drag = { x: event.clientX, y: event.clientY }
  }
  const onUp = () => (drag = null)
  const onWheel = (event: WheelEvent) => {
    event.preventDefault()
    spread = Math.max(0, Math.min(2.5, spread - event.deltaY * 0.002))
  }
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  stage.addEventListener('wheel', onWheel, { passive: false })
  return () => {
    stop()
    stage.remove()
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
}
