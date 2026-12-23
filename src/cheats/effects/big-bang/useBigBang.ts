import { useCheatState } from '../../cheat-store'
import { useOneShot } from '../useOneShot'
import { detonate } from './detonate'

/** BIGBANG: blows up the page on screen, once each time the code is typed. */
export function useBigBang() {
  useOneShot(useCheatState().bigBangs, detonate)
}
