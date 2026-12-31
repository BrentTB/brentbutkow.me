import { CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDialogChrome } from '../components/utils/useDialogChrome'
import { useMediaQuery } from '../components/utils/useMediaQuery'
import { rebuildPage } from './exploded-store'
import styles from './ExplodedView.module.scss'
import { Layer, readLayers } from './page-layers'
import { usePoseControls } from './usePoseControls'

/** How long the page takes to come apart, and to go back together. */
export const FOLD_MS = 900
const LAYER_GAP_PX = 46
const OPEN_SCALE = 0.75

function LayerPlane({ layer: { boxes, pieces }, z }: { layer: Layer; z: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!ref.current) return
    // The copies are of real links and buttons, which nobody should land on here.
    ref.current.inert = true
    ref.current.append(...pieces)
  }, [pieces])
  return (
    <div ref={ref} className={styles.layer} style={{ transform: `translateZ(${z}px)` }}>
      {boxes.map(({ tag, ...box }, index) => (
        <div key={index} className={styles.box} style={box}>
          <span className={styles.tag}>{tag}</span>
        </div>
      ))}
    </div>
  )
}

/** The page pulled apart into its layers, to turn over and look at from the side. */
export function ExplodedView() {
  const stageRef = useRef<HTMLDivElement>(null)
  // Read on the first render, while nothing covers the page yet.
  const [layers] = useState(() => readLayers(document.getElementById('root') ?? document.body))
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { pose, dragging } = usePoseControls(stageRef)

  const close = useCallback(() => {
    if (still) return rebuildPage()
    setLeaving(true)
    setOpen(false)
  }, [still])
  const { panelRef } = useDialogChrome(close)

  useEffect(() => {
    // Laid out flat first, so there is something to unfold from.
    stageRef.current?.getBoundingClientRect()
    setOpen(true)
  }, [])

  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(rebuildPage, FOLD_MS)
    return () => clearTimeout(timer)
  }, [leaving])

  // The page underneath has to stay where its copy was taken from.
  useEffect(() => {
    const { style } = document.documentElement
    const { overflow } = style
    style.overflow = 'hidden'
    return () => {
      style.overflow = overflow
    }
  }, [])

  const middle = (layers.length - 1) / 2
  const gap = open ? LAYER_GAP_PX * pose.spread : 0
  return (
    <div
      className={styles.dialog}
      role="dialog"
      aria-modal="true"
      aria-label="This page, pulled apart"
    >
      <div
        ref={stageRef}
        className={dragging ? `${styles.stage} ${styles.dragging}` : styles.stage}
        style={{ '--fold': `${FOLD_MS}ms` } as CSSProperties}
      >
        <div
          className={styles.scene}
          aria-hidden="true"
          style={{
            transform: open
              ? `scale(${OPEN_SCALE}) rotateX(${pose.x}deg) rotateY(${pose.y}deg)`
              : 'none',
          }}
        >
          {layers.map((layer, index) => (
            <LayerPlane key={index} layer={layer} z={(index - middle) * gap} />
          ))}
        </div>
      </div>
      <div ref={panelRef} className={leaving ? `${styles.bar} ${styles.barLeaving}` : styles.bar}>
        <p className={styles.hint}>
          <span className={styles.forMouse}>Drag to turn it. Scroll to spread the layers.</span>
          <span className={styles.forTouch}>Drag to turn it. Pinch to spread the layers.</span>
        </p>
        <button type="button" className={styles.button} onClick={close}>
          Put it back together
        </button>
      </div>
    </div>
  )
}
