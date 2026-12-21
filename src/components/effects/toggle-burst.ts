import { GLYPHS } from './GlyphField/engine/field'

const BURST = { count: 48, minDistance: 40, maxDistance: 190, durationMs: 950 } as const
// The fallen glyphs sit where they landed for holdMs before fading out.
const FALL = {
  count: 12,
  spread: 34,
  drop: 70,
  durationMs: 650,
  holdMs: 1000,
  fadeMs: 350,
} as const

const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]

function spawnGlyph(x: number, y: number, color: string): HTMLSpanElement {
  const span = document.createElement('span')
  span.textContent = pick(GLYPHS)
  span.setAttribute('aria-hidden', 'true')
  Object.assign(span.style, {
    position: 'fixed',
    left: `${x}px`,
    top: `${y}px`,
    zIndex: '9999',
    pointerEvents: 'none',
    font: '600 14px var(--font-mono)',
    color,
    textShadow: `0 0 8px ${color}`,
    translate: '-50% -50%',
  })
  document.body.appendChild(span)
  return span
}

/**
 * One-shot glyph effect from the mode toggle: turning Fun on sprays gold glyphs out of the switch,
 * turning it off drops a few grey ones that sit for a moment, then fade. Does nothing under reduced motion.
 */
export function playToggleBurst(origin: Element, toFun: boolean): void {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const rect = origin.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2

  if (toFun) {
    for (let i = 0; i < BURST.count; i++) {
      const angle = (i / BURST.count) * Math.PI * 2 + Math.random() * 0.4
      const distance = BURST.minDistance + Math.random() * (BURST.maxDistance - BURST.minDistance)
      const glyph = spawnGlyph(x, y, 'var(--accent)')
      glyph
        .animate(
          [
            { transform: 'translate(0, 0) scale(0.4)', opacity: 1 },
            {
              transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(1.1) rotate(${Math.random() * 180 - 90}deg)`,
              opacity: 0,
            },
          ],
          {
            duration: BURST.durationMs * (0.7 + Math.random() * 0.5),
            easing: 'cubic-bezier(.15,.8,.3,1)',
          }
        )
        .finished.finally(() => glyph.remove())
    }
    return
  }

  const total = FALL.durationMs + FALL.holdMs + FALL.fadeMs
  const landed = FALL.durationMs / total
  const fadeStart = (FALL.durationMs + FALL.holdMs) / total
  for (let i = 0; i < FALL.count; i++) {
    const dx = (Math.random() - 0.5) * FALL.spread
    const end = `translate(${dx * 0.4}px, ${FALL.drop * (0.6 + Math.random() * 0.6)}px)`
    const glyph = spawnGlyph(x + dx, y, 'var(--muted)')
    glyph
      .animate(
        [
          { transform: 'translate(0, 0)', opacity: 0.9, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { transform: end, opacity: 0.8, offset: landed },
          { transform: end, opacity: 0.8, offset: fadeStart },
          { transform: end, opacity: 0 },
        ],
        { duration: total, delay: i * 25, fill: 'backwards' }
      )
      .finished.finally(() => glyph.remove())
  }
}
