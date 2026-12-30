import { updateCheatState } from '../cheats/cheat-store'
import { startOutage } from './load-shedding'

// The outage is part of the cheat state, so it ends with the other cheats on a switch to Professional.
export const startLoadShedding = (stage: number) =>
  updateCheatState((current) => ({ ...current, outage: startOutage(stage) }))

export const endLoadShedding = () => updateCheatState((current) => ({ ...current, outage: null }))
