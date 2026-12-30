import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useMediaQuery } from '../components/utils/useMediaQuery'
import { useFunMode } from '../contexts/useFunMode'
import { screensaverStartsAt } from '../screensaver/screensaver-paths'
import styles from './window-link.module.scss'
import {
  isBehind,
  LinkMessage,
  Pane,
  parseMessage,
  Peer,
  PEER_TIMEOUT_MS,
  settlePanes,
  streamBetween,
  updatePeers,
  zoomOf,
} from './window-link'

const CHANNEL = 'bb-windows'
const SPEAK_MS = 120
const FONT = '500 16px "IBM Plex Mono", monospace'
const FALLBACK_COLOUR = '#e9b872' // matches --accent

/** Where the page starts inside its window, as last shown by a pointer. */
type Offset = { x: number; y: number }

/**
 * Where this page sits on the screen. Without an offset the page is taken to be centred in its window,
 * under the browser's own bars, which is wrong for one half of a split window.
 */
const readPane = (offset: Offset | null): Pane => ({
  x: window.screenX + (offset?.x ?? Math.max(0, (window.outerWidth - window.innerWidth) / 2)),
  y: window.screenY + (offset?.y ?? Math.max(0, window.outerHeight - window.innerHeight)),
  width: window.innerWidth,
  height: window.innerHeight,
  frame: {
    x: window.screenX,
    y: window.screenY,
    width: window.outerWidth,
    height: window.outerHeight,
  },
  measured: offset !== null,
})

/** Joins this window to the others the site is open in, and draws glyphs flying between them. */
function link(): () => void {
  const id = crypto.randomUUID()
  const channel = new BroadcastChannel(CHANNEL)
  let peers: Peer[] = []
  let canvas: HTMLCanvasElement | null = null
  let frame = 0
  let colour = FALLBACK_COLOUR
  let offset: Offset | null = null

  const say = (pane: Pane | null) => channel.postMessage({ id, pane } satisfies LinkMessage)

  const stopDrawing = () => {
    cancelAnimationFrame(frame)
    frame = 0
    canvas?.remove()
    canvas = null
  }

  const draw = () => {
    const now = Date.now()
    peers = peers.filter((peer) => now - peer.seenAt < PEER_TIMEOUT_MS && inView(peer))
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || peers.length === 0) return stopDrawing()
    const scale = window.devicePixelRatio || 1
    const width = Math.round(window.innerWidth * scale)
    const height = Math.round(window.innerHeight * scale)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const own = readPane(offset)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, own.width, own.height)
    ctx.font = FONT
    ctx.fillStyle = colour
    for (const peer of peers) {
      const isFirst = id < peer.id
      const [a, b] = isFirst ? settlePanes(own, peer.pane) : settlePanes(peer.pane, own)
      const { x: left, y: top } = isFirst ? a : b
      for (const { character, x, y, alpha } of streamBetween(a, b, now)) {
        ctx.globalAlpha = alpha
        ctx.fillText(character, x - left, y - top)
      }
    }
    frame = requestAnimationFrame(draw)
  }

  const inView = ({ pane }: Peer): boolean => {
    const own = readPane(offset)
    return !isBehind(own, pane, zoomOf(own, window.devicePixelRatio || 1))
  }

  const startDrawing = () => {
    if (canvas) return
    colour =
      getComputedStyle(document.documentElement).getPropertyValue('--accent') || FALLBACK_COLOUR
    canvas = document.createElement('canvas')
    canvas.className = styles.stream
    canvas.setAttribute('aria-hidden', 'true')
    document.body.append(canvas)
    frame = requestAnimationFrame(draw)
  }

  channel.onmessage = ({ data }: MessageEvent<unknown>) => {
    const message = parseMessage(data)
    if (!message) return
    peers = updatePeers(peers, message, Date.now())
    if (peers.some(inView) && !document.hidden) startDrawing()
  }

  // A tab behind another one has no place on the screen, so it says nothing.
  const speak = () => {
    if (!document.hidden) say(readPane(offset))
  }
  const onVisibility = () => {
    if (!document.hidden) return speak()
    say(null)
    stopDrawing()
  }
  const leave = () => say(null)
  // Kept relative to the window, so it holds when the window is dragged somewhere else.
  const measure = ({ screenX, screenY, clientX, clientY }: PointerEvent) => {
    offset = { x: screenX - clientX - window.screenX, y: screenY - clientY - window.screenY }
  }
  speak()
  const timer = setInterval(speak, SPEAK_MS)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', leave)
  window.addEventListener('pointermove', measure)
  window.addEventListener('pointerdown', measure)

  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', leave)
    window.removeEventListener('pointermove', measure)
    window.removeEventListener('pointerdown', measure)
    leave()
    channel.close()
    stopDrawing()
  }
}

/**
 * Two windows of the site open side by side in Fun mode notice each other, and glyphs stream between them.
 * Off under reduced motion, and on the pages people are busy watching.
 */
export function useWindowLink() {
  const { isFunMode } = useFunMode()
  const { pathname } = useLocation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const enabled = isFunMode && !still && screensaverStartsAt(pathname)

  useEffect(() => {
    if (!enabled || typeof BroadcastChannel === 'undefined') return
    return link()
  }, [enabled])
}
