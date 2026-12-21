import { useRef, useState } from 'react'
import { useIsomorphicLayoutEffect } from '../../../../components/utils/useIsomorphicLayoutEffect'
import { GLYPHS } from '../../../../components/effects/GlyphField/engine/field'

export const DECODE_MS = 450

/** One entry per character of the text: the glyph drawn over it, or null once it shows for real. */
export type GlyphOverlay = (string | null)[]

const SETTLED: GlyphOverlay = []

const randomGlyph = (random: () => number): string => GLYPHS[Math.floor(random() * GLYPHS.length)]

const overlayAt = (
  chars: string[],
  revealAt: number[],
  elapsed: number,
  random: () => number
): GlyphOverlay =>
  chars.map((char, i) => (elapsed >= revealAt[i] || /\s/.test(char) ? null : randomGlyph(random)))

/**
 * Each time `text` changes, it resolves out of the Fun-mode glyph field: every character starts
 * covered by a glyph and settles roughly left to right over `DECODE_MS`. The glyphs only cover the
 * real characters, so the text keeps its own line breaks throughout. Returns an empty overlay when
 * nothing is covered: on the first text, once settled, and for reduced-motion users.
 */
export function useDecodeGlyphs(text: string, random: () => number = Math.random): GlyphOverlay {
  const [overlay, setOverlay] = useState<GlyphOverlay>(SETTLED)
  const settled = useRef(text)

  // A layout effect, so the new text is covered before the browser first paints it.
  useIsomorphicLayoutEffect(() => {
    if (settled.current === text) return
    settled.current = text

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setOverlay(SETTLED)
      return
    }

    const chars = [...text]
    // Left-to-right sweep with some jitter, all settled by DECODE_MS.
    const revealAt = chars.map(
      (_, i) => (i / chars.length) * DECODE_MS * 0.6 + random() * DECODE_MS * 0.4
    )
    setOverlay(overlayAt(chars, revealAt, 0, random))
    let start: number | null = null
    let frame = 0
    const tick = (now: number) => {
      start ??= now
      const elapsed = now - start
      if (elapsed >= DECODE_MS) {
        setOverlay(SETTLED)
        return
      }
      setOverlay(overlayAt(chars, revealAt, elapsed, random))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text, random])

  return overlay
}
