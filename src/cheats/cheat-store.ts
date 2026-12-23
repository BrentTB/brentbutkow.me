import { useSyncExternalStore } from 'react'
import { unlock, VisitorAchievement } from '../achievements/visitor-achievements'
import { createShuffledCycle } from '../utils/shuffled-cycle'
import { Cheat, cheatIds, cheats, isCheatAllowed } from './cheat-codes'
import { applyCheat, CheatState, INITIAL_CHEAT_STATE, isCheatOn } from './cheat-state'

// Lives in memory: it follows the visitor between pages, and a reload starts a new game.
let state = INITIAL_CHEAT_STATE
const listeners = new Set<() => void>()

export const getCheatState = (): CheatState => state

const getServerCheatState = (): CheatState => INITIAL_CHEAT_STATE

export function subscribeToCheats(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useCheatState = (): CheatState =>
  useSyncExternalStore(subscribeToCheats, getCheatState, getServerCheatState)

export function updateCheatState(update: (current: CheatState) => CheatState) {
  state = update(state)
  listeners.forEach((listener) => listener())
}

export function activateCheat(cheat: Cheat) {
  updateCheatState((current) => applyCheat(current, cheat))
  unlock(VisitorAchievement.usedCheat)
}

const arrowPool = createShuffledCycle(cheatIds.filter((id) => cheats[id].inArrowPool))

/**
 * The arrow code's payoff: a random cheat, with no repeats until each has had a turn. Skips one that
 * is already on, since picking it would only switch it off.
 */
export function activateRandomCheat(isFunMode: boolean) {
  const cheat = arrowPool.next((id) => isCheatAllowed(id, isFunMode) && !isCheatOn(state, id))
  if (cheat) activateCheat(cheat)
}
