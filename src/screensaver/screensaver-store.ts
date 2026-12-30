import { useSyncExternalStore } from 'react'

let running = false
const listeners = new Set<() => void>()

function set(next: boolean) {
  if (running === next) return
  running = next
  listeners.forEach((listener) => listener())
}

export const startScreensaver = () => set(true)
export const stopScreensaver = () => set(false)

export const isScreensaverRunning = (): boolean => running

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useScreensaverRunning = (): boolean =>
  useSyncExternalStore(subscribe, isScreensaverRunning, () => false)
