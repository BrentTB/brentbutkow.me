import { RefObject, useEffect, useRef } from 'react'
import { Chase, Point, stepChase } from './searchlight-chase'

/** Marks a light that has caught the mouse. The stylesheet focuses it. */
export const LOCKED_ATTRIBUTE = 'data-locked'
/** How many lights have the mouse, on the element holding them, so that together they don't glare. */
const LOCKED_COUNT = '--locked'
/** The longest step a chase takes, for the first frame after the tab was in the background. */
const MAX_STEP_SECONDS = 0.05

type Beam = { route: HTMLElement; light: HTMLElement; chase: Chase; centre: Point; radius: number }

/**
 * Lets the first `lit` searchlights in `container` chase the mouse. Each child is a light's route, which
 * the stylesheet moves, and the light inside it is what strays. Touch never sets one off.
 */
export function useSearchlights(container: RefObject<HTMLElement>, lit: number) {
  const beams = useRef<Beam[]>([])
  const mouse = useRef<Point | null>(null)

  useEffect(() => {
    const element = container.current
    if (!element) return
    if (beams.current[0]?.route !== element.firstElementChild) {
      beams.current = [...element.children].map((route) => ({
        route: route as HTMLElement,
        light: route.firstElementChild as HTMLElement,
        chase: { locked: false, x: 0, y: 0 },
        centre: { x: 0, y: 0 },
        radius: 0,
      }))
    }

    const show = ({ route, light, chase }: Beam) => {
      light.toggleAttribute(LOCKED_ATTRIBUTE, chase.locked)
      light.style.translate = `${chase.x}px ${chase.y}px`
      route.style.animationPlayState = chase.locked ? 'paused' : ''
    }
    // A light going out closes where it is.
    for (const beam of beams.current.slice(Math.max(lit, 0))) {
      beam.chase.locked = false
      show(beam)
    }
    if (lit <= 0) return
    const chasing = beams.current.slice(0, lit)

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      mouse.current ??= { x: 0, y: 0 }
      mouse.current.x = event.clientX
      mouse.current.y = event.clientY
    }
    const onLeave = () => {
      mouse.current = null
    }

    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const seconds = Math.min(Math.max(now - last, 0) / 1000, MAX_STEP_SECONDS)
      last = now
      // Every read comes before any write, so the browser lays the page out once.
      for (const beam of chasing) {
        const { left, top, width } = beam.route.getBoundingClientRect()
        beam.radius = width / 2
        beam.centre.x = left + beam.radius
        beam.centre.y = top + beam.radius
      }
      let locked = 0
      for (const beam of chasing) {
        stepChase(beam.chase, beam.centre, mouse.current, beam.radius, seconds)
        if (beam.chase.locked) locked++
        show(beam)
      }
      element.style.setProperty(LOCKED_COUNT, String(Math.max(locked, 1)))
      frame = requestAnimationFrame(tick)
    })
    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [container, lit])
}
