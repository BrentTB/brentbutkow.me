export const MAX_STAGE = 8
export const DEFAULT_STAGE = 4

/** Each stage keeps the lights off for this much longer. */
export const MS_PER_STAGE = 15_000

/** How long the lights flicker, going out and coming back. */
export const FLICKER_MS = 700

export type Outage = { stage: number; endsAt: number }

export const startOutage = (stage: number): Outage => ({
  stage,
  endsAt: Date.now() + stage * MS_PER_STAGE,
})

/** What a console answers when the stage changes. Stage 0 is the power coming back. */
export const stageReply = (stage: number): string =>
  stage === 0 ? 'And there was light.' : `Stage ${stage}. I hope your laptop is charged.`

/** How many of the breakers are still down. One goes back up for each stage's worth of time. */
export const breakersDown = (msLeft: number): number =>
  Math.max(0, Math.ceil(msLeft / MS_PER_STAGE))

/** Time left as `1:05`. */
export function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
