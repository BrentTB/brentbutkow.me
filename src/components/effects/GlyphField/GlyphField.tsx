import { useRef } from 'react'
import { useMediaQuery } from '../../utils/useMediaQuery'
import styles from './GlyphField.module.scss'
import { useGlyphField } from './useGlyphField'

/** Fun-mode background: a field of glyphs with oozing blobs of light and a gold cursor trail. */
export function GlyphField() {
  const baseRef = useRef<HTMLCanvasElement | null>(null)
  const haloRef = useRef<HTMLCanvasElement | null>(null)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  useGlyphField(baseRef, haloRef, still)

  return (
    <div className={styles.layer} aria-hidden="true">
      <canvas ref={baseRef} className={styles.canvas} />
      <canvas ref={haloRef} className={styles.canvas} />
    </div>
  )
}
