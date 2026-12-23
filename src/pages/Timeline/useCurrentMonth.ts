import { useSyncExternalStore } from 'react'
import { monthIndex } from './engine/period'

// Baked in by vite.config.ts. The prerendered page is drawn up to this month, so hydration starts there.
export const BUILD_MONTH = Number(import.meta.env.VITE_BUILD_MONTH)

const noSubscription = () => () => {}
const endOfCurrentMonth = () => {
  const today = new Date()
  return monthIndex(today.getFullYear(), today.getMonth()) + 1
}

/** The end of the visitor's current month, as a month index. */
export function useCurrentMonth(): number {
  return useSyncExternalStore(noSubscription, endOfCurrentMonth, () => BUILD_MONTH)
}
