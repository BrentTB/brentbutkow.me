import { useCheatState } from '../../cheat-store'
import { useOneShot } from '../useOneShot'
import { driveTank } from './drive-tank'

/** GIVEUSATANK: one tank, one pass across the page, each time the code is typed. */
export function useTank() {
  useOneShot(useCheatState().tanks, driveTank)
}
