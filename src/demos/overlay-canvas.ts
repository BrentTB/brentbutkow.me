/** A canvas over the whole window that lets clicks through, sized for the screen's pixels. */
export function overlayCanvas() {
  const canvas = document.createElement('canvas')
  canvas.style.cssText =
    'position:fixed;inset:0;z-index:27;pointer-events:none;width:100%;height:100%'
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')!
  const fit = () => {
    const scale = window.devicePixelRatio || 1
    canvas.width = window.innerWidth * scale
    canvas.height = window.innerHeight * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }
  fit()
  window.addEventListener('resize', fit)
  return {
    ctx,
    remove: () => {
      window.removeEventListener('resize', fit)
      canvas.remove()
    },
  }
}

export const DEMO_PANEL = 'demo-panel'

export const onPanel = (event: Event): boolean =>
  event.target instanceof Element && event.target.closest(`#${DEMO_PANEL}`) !== null

/** Calls `step` every frame with the seconds since the last one. */
export function everyFrame(step: (dt: number) => void): () => void {
  let last = performance.now()
  let frame = requestAnimationFrame(function run(now) {
    step(Math.min(0.033, (now - last) / 1000))
    last = now
    frame = requestAnimationFrame(run)
  })
  return () => cancelAnimationFrame(frame)
}
