import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useFunMode } from '../contexts/useFunMode'
import { ProcessName, useIsAlive } from '../processes/processes'
import { FaviconPlayer } from './favicon-player'
import { drawFavicon } from './favicon-renderer'
import { CHROME_MIN_FRAME_MS, HOME_TAB_ICON, tabIconFor, type Frame } from './favicon-timeline'

/** Pixel size of the drawn frames: a 16px tab icon on a 2× screen. */
const ICON_PX = 32
/** An empty image, so the browser has nothing to draw. */
const NO_ICON = 'data:,'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
/** Never wake sooner than a frame at 60 Hz, whatever a keyframe asks for. */
const MIN_WAKE_MS = 16

/** Chromium browsers (Chrome, Edge, Opera, Brave) all carry `Chrome/` in their user agent. */
const isChromium = () => /\bChrome\//.test(navigator.userAgent)

/** The home path at rest is exactly what the static icon files show, so those are used instead. */
const isStaticFrame = (frame: Frame) =>
  frame.text === HOME_TAB_ICON && !frame.cursor && !frame.glitch && !frame.yoffs && !frame.toggle

const frameKey = (frame: Frame) =>
  `${frame.text}|${frame.cursor ? 1 : 0}|${frame.yoffs?.join(',') ?? ''}|${frame.glitch?.seed ?? ''}|${frame.toggle?.knob ?? ''}`

/**
 * Animates the tab icon: the page's terminal path (`~bb`, `~gs`…), typed over on navigation, an idle
 * animation every few seconds, a switch flipping when the Professional/Fun mode changes, and a zzz loop
 * while the tab is in the background. Under reduced motion
 * it only swaps in each page's path. The `<link rel="icon">` files in index.html stay the plain `~bb`
 * frame, which is what crawlers, Safari and unloaded tabs see.
 */
export function useAnimatedFavicon() {
  const { pathname } = useLocation()
  const pathnameRef = useRef(pathname)
  pathnameRef.current = pathname
  const navigateRef = useRef<((path: string) => void) | null>(null)
  const flipRef = useRef<((on: boolean) => void) | null>(null)
  const { isFunMode } = useFunMode()
  const shownMode = useRef(isFunMode)
  const alive = useIsAlive(ProcessName.favicon)

  // Runs until the terminal kills it. The motion preference is read here rather than through React state: a re-render of
  // the router while the prerendered page hydrates would make React discard the server HTML.
  useEffect(() => {
    const links = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'))
    if (!links.length) return
    if (!alive) {
      links.forEach((link) => link.setAttribute('href', NO_ICON))
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = ICON_PX
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const originals = links.map((link) => link.getAttribute('href') ?? '')
    const chromium = isChromium()
    const motionQuery =
      typeof window.matchMedia === 'function' ? window.matchMedia(REDUCED_MOTION) : null
    const makePlayer = () => {
      const next = new FaviconPlayer(tabIconFor(pathnameRef.current), performance.now(), {
        motion: !motionQuery?.matches,
        minFrameMs: chromium ? CHROME_MIN_FRAME_MS : 0,
      })
      if (document.hidden) next.hide(performance.now())
      return next
    }
    let player = makePlayer()
    let lastKey = ''
    let timer: number | undefined

    const draw = (frame: Frame) => {
      const key = isStaticFrame(frame) ? 'static' : frameKey(frame)
      if (key === lastKey) return
      lastKey = key
      if (key === 'static') {
        links.forEach((link, i) => link.setAttribute('href', originals[i]))
        return
      }
      drawFavicon(ctx, frame)
      const url = canvas.toDataURL('image/png')
      links.forEach((link) => link.setAttribute('href', url))
    }

    const run = () => {
      window.clearTimeout(timer)
      const { frame, nextChangeMs } = player.tick(performance.now())
      draw(frame)
      if (Number.isFinite(nextChangeMs)) {
        timer = window.setTimeout(run, Math.max(nextChangeMs, MIN_WAKE_MS))
      }
    }

    const onVisibility = () => {
      if (document.hidden) player.hide(performance.now())
      else player.show(performance.now())
      run()
    }

    const onMotionChange = () => {
      player = makePlayer()
      run()
    }

    navigateRef.current = (path) => {
      player.navigate(path, performance.now())
      run()
    }
    flipRef.current = (on) => {
      player.flip(on, performance.now())
      run()
    }
    document.addEventListener('visibilitychange', onVisibility)
    motionQuery?.addEventListener('change', onMotionChange)
    run()

    return () => {
      navigateRef.current = null
      flipRef.current = null
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      motionQuery?.removeEventListener('change', onMotionChange)
      links.forEach((link, i) => link.setAttribute('href', originals[i]))
    }
  }, [alive])

  useEffect(() => {
    navigateRef.current?.(tabIconFor(pathname))
  }, [pathname])

  // Only a real flip plays the switch, not the first render or StrictMode's second effect run.
  useEffect(() => {
    if (isFunMode === shownMode.current) return
    shownMode.current = isFunMode
    flipRef.current?.(isFunMode)
  }, [isFunMode])
}
