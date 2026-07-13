// UI-facing types for the QuantumScript playground.

export const RunStatus = {
  idle: 'idle',
  running: 'running',
  paused: 'paused',
  halted: 'halted',
  error: 'error',
} as const
export type RunStatus = (typeof RunStatus)[keyof typeof RunStatus]

export interface QtsExample {
  id: string
  title: string
  blurb: string
  source: string
  argsText: string
  /** Shown beside the load control when the example is heavy (memory / instruction count). */
  note?: string
}
