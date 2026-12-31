import { useSyncExternalStore } from 'react'

export type ToggleStore = {
  start: () => void
  stop: () => void
  isOn: () => boolean
  useIsOn: () => boolean
}

/** Something that is on or off for the whole page, which code outside React can start and stop. */
export function createToggleStore(): ToggleStore {
  let on = false
  const listeners = new Set<() => void>()
  const set = (next: boolean) => {
    if (on === next) return
    on = next
    listeners.forEach((listener) => listener())
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  const isOn = () => on
  return {
    start: () => set(true),
    stop: () => set(false),
    isOn,
    useIsOn: () => useSyncExternalStore(subscribe, isOn, () => false),
  }
}
