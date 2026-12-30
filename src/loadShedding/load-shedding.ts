import { useSyncExternalStore } from 'react'

export const MAX_STAGE = 8
export const DEFAULT_STAGE = 4

/** Each stage keeps the lights off for this much longer. */
export const MS_PER_STAGE = 15_000

export type Outage = { stage: number; endsAt: number }

// Lives in memory: the dark follows the visitor between pages, and a reload brings the power back.
let outage: Outage | null = null
const listeners = new Set<() => void>()

function set(next: Outage | null) {
  outage = next
  listeners.forEach((listener) => listener())
}

export const startLoadShedding = (stage: number) =>
  set({ stage, endsAt: Date.now() + stage * MS_PER_STAGE })

export const endLoadShedding = () => set(null)

export const currentOutage = (): Outage | null => outage

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useOutage = (): Outage | null =>
  useSyncExternalStore(subscribe, currentOutage, () => null)

/** Time left as `1:05`. */
export function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
