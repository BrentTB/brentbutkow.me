/** The longest step handed out, so a page that was frozen carries on instead of leaping ahead. */
export const MAX_STEP_SECONDS = 0.033

/** Calls `step` every frame with the seconds since the last one. Returns a function that stops it. */
export function everyFrame(step: (dt: number) => void): () => void {
  let last: number | null = null
  let frame = requestAnimationFrame(function run(now) {
    step(last === null ? 0 : Math.min(MAX_STEP_SECONDS, (now - last) / 1000))
    last = now
    frame = requestAnimationFrame(run)
  })
  return () => cancelAnimationFrame(frame)
}
