import { useSyncExternalStore } from 'react'
import { getProgress, getServerProgress, subscribe, VisitorProgress } from './visitor-achievements'

/** Live visitor-achievement progress. Prerender and hydration see empty progress. */
export const useVisitorAchievements = (): VisitorProgress =>
  useSyncExternalStore(subscribe, getProgress, getServerProgress)
