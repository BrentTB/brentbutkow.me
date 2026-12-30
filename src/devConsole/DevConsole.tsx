import { useDevConsole } from './useDevConsole'

/** Mounts the browser console greeting inside the router and Fun-mode provider it needs. */
export function DevConsole() {
  useDevConsole()
  return null
}
